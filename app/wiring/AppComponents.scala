package wiring

import com.google.auth.oauth2.ServiceAccountCredentials
import com.gu.googleauth.*
import com.gu.play.secretrotation.{RotatingSecretComponents, SnapshotProvider, TransitionTiming}
import com.gu.play.secretrotation.aws.parameterstore.{AwsSdkV2, SecretSupplier}
import play.api.routing.Router
import controllers.*
import controllers.banner.*
import controllers.epic.*
import controllers.gutter.*
import controllers.AccessManagementController
import play.api.ApplicationLoader.Context
import play.api.libs.ws.ahc.AhcWSComponents
import play.api.mvc.AnyContent
import play.api.{BuiltInComponentsFromContext, NoHttpFiltersComponents}
import router.Routes
import services.{
  Aws,
  BigQueryService,
  CapiService,
  DynamoArchivedBannerDesigns,
  DynamoArchivedChannelTests,
  DynamoBanditData,
  DynamoBannerDesigns,
  DynamoCampaigns,
  DynamoChannelTests,
  DynamoChannelTestsAudit,
  DynamoPermissionsCache,
  DynamoSlotSpend,
  DynamoSuperMode,
  GoogleChatService,
  Inline1AnalyticsService,
  LTV3Service,
  NewslettersService,
  ProductCatalogCache,
  S3
}
import software.amazon.awssdk.services.dynamodb.DynamoDbClient
import software.amazon.awssdk.services.ssm.SsmClient
import software.amazon.awssdk.services.s3.model.GetObjectRequest

import java.time.Duration
import controllers.promos.PromoCampaignsController
import controllers.promos.PromosController
import controllers.promos.CountryController
import services.promo.DynamoPromoCampaigns
import services.promo.DynamoPromos

class AppComponents(context: Context, stage: String)
    extends BuiltInComponentsFromContext(context)
    with AhcWSComponents
    with NoHttpFiltersComponents
    with AssetsComponents
    with RotatingSecretComponents
    with Filters {

  override val secretStateSupplier: SnapshotProvider = new SecretSupplier(
    TransitionTiming(
      usageDelay = Duration.ofMinutes(3),
      overlapDuration = Duration.ofHours(2)
    ),
    s"/admin-console/$stage/play.http.secret.key",
    AwsSdkV2(
      SsmClient.builder
        .region(Aws.region)
        .credentialsProvider(Aws.credentialsProvider)
        .build()
    )
  )

  override def authConfig = {
    val clientId = configuration.get[String]("googleAuth.clientId")
    val clientSecret = configuration.get[String]("googleAuth.clientSecret")
    val redirectUrl = configuration.get[String]("googleAuth.redirectUrl")
    val domain = configuration.get[String]("googleAuth.domain")

    GoogleAuthConfig(
      clientId,
      clientSecret,
      redirectUrl,
      List(domain),
      antiForgeryChecker = AntiForgeryChecker(
        secretStateSupplier,
        AntiForgeryChecker.signatureAlgorithmFromPlay(httpConfiguration)
      )
    )
  }

  // https://github.com/guardian/play-googleauth#implement-googlegroups-based-access-control-using-the-directory-api
  override val groupChecker = {
    val request = GetObjectRequest
      .builder()
      .bucket("support-admin-console")
      .key("google-auth-service-account-certificate.json")
      .build()
    val stream = S3.s3Client
      .getObject(request)

    val googleServiceAccountCredential = ServiceAccountCredentials.fromStream(stream)
    stream.close()

    val impersonatedUser = configuration.get[String]("googleAuth.serviceAccount.impersonatedUser")

    new GoogleGroupChecker(
      impersonatedUser,
      googleServiceAccountCredential,
      Duration.ofHours(1)
    )
  }

  private val twoFactorAuthEnforceGoogleGroup = configuration.get[String]("googleAuth.2faEnforceGroup")
  private val allowedGoogleGroups: Set[String] = configuration.get[String]("googleAuth.allowedGroups").split(',').toSet

  private val authAction =
    new AuthAction[AnyContent](authConfig, controllers.routes.Login.loginAction, controllerComponents.parsers.default)(
      using executionContext
    ) andThen
      // User must have 2fa enforced
      requireGroup[AuthAction.UserIdentityRequest](Set(twoFactorAuthEnforceGoogleGroup)) andThen
      // User must be in at least one of the allowed groups
      requireGroup[AuthAction.UserIdentityRequest](allowedGoogleGroups)

  private val runtime = zio.Runtime.default

  val capiService = new CapiService(configuration.get[String]("capi.apiKey"), wsClient)

  val newslettersService = new NewslettersService(wsClient)

  val chatService = new GoogleChatService(configuration.get[String]("chat.webhookUrl"), wsClient)

  val dynamoClient = DynamoDbClient.builder
    .region(Aws.region)
    .credentialsProvider(Aws.credentialsProvider)
    .build

  val permissionsService = new DynamoPermissionsCache(stage, dynamoClient, runtime)

  val dynamoTestsService = new DynamoChannelTests(stage, dynamoClient)
  val dynamoArchivedChannelTests = new DynamoArchivedChannelTests(stage, dynamoClient)
  val dynamoTestsAuditService = new DynamoChannelTestsAudit(stage, dynamoClient)

  val dynamoCampaignsService = new DynamoCampaigns(stage, dynamoClient)
  val dynamoPromoCampaignsService = new DynamoPromoCampaigns(stage, dynamoClient)

  val dynamoPromosService = new DynamoPromos(stage, dynamoClient)

  val dynamoSuperModeService = new DynamoSuperMode(dynamoClient)

  val dynamoBannerDesigns = new DynamoBannerDesigns(stage, dynamoClient)
  val dynamoArchivedBannerDesigns = new DynamoArchivedBannerDesigns(stage, dynamoClient)

  val dynamoBanditData = new DynamoBanditData(stage, dynamoClient)

  val sdcUrlOverride: Option[String] = sys.env.get("SDC_URL")

  val bigQueryClientConfig = configuration.get[String]("gcp-wif-credentials-config")
  val bigQueryClient = BigQueryService.createClient(stage, bigQueryClientConfig)
  val ltv3Service = new LTV3Service(bigQueryClient)
  val inline1AnalyticsService = new Inline1AnalyticsService(bigQueryClient)

  val productCatalogCache = new ProductCatalogCache(stage, runtime, wsClient)

  val dynamoSlotSpend = new DynamoSlotSpend(dynamoClient, stage)

  override lazy val router: Router = new Routes(
    httpErrorHandler,
    new Application(authAction, controllerComponents, stage, permissionsService, sdcUrlOverride),
    new Login(authConfig, wsClient, controllerComponents),
    new SwitchesController(authAction, controllerComponents, stage, runtime),
    new EpicTestsController(
      authAction,
      controllerComponents,
      stage,
      runtime,
      dynamoTestsService,
      dynamoArchivedChannelTests,
      dynamoTestsAuditService
    ),
    new HeaderTestsController(
      authAction,
      controllerComponents,
      stage,
      runtime,
      dynamoTestsService,
      dynamoArchivedChannelTests,
      dynamoTestsAuditService
    ),
    new LiveblogEpicTestsController(
      authAction,
      controllerComponents,
      stage,
      runtime,
      dynamoTestsService,
      dynamoArchivedChannelTests,
      dynamoTestsAuditService
    ),
    new AppleNewsEpicTestsController(
      authAction,
      controllerComponents,
      stage,
      runtime,
      dynamoTestsService,
      dynamoArchivedChannelTests,
      dynamoTestsAuditService
    ),
    new BannerTestsController(
      authAction,
      controllerComponents,
      stage,
      runtime,
      dynamoTestsService,
      dynamoArchivedChannelTests,
      dynamoTestsAuditService
    ),
    new BannerTestsController2(
      authAction,
      controllerComponents,
      stage,
      runtime,
      dynamoTestsService,
      dynamoArchivedChannelTests,
      dynamoTestsAuditService
    ),
    new BannerDeployController(authAction, controllerComponents, stage, runtime),
    new BannerDeployController2(authAction, controllerComponents, stage, runtime),
    new VariantBannerDeployScheduleController(authAction, controllerComponents, stage, runtime),
    new GutterLiveblogTestsController(
      authAction,
      controllerComponents,
      stage,
      runtime,
      dynamoTestsService,
      dynamoArchivedChannelTests,
      dynamoTestsAuditService
    ),
    new ChannelSwitchesController(authAction, controllerComponents, stage, runtime),
    new ExclusionsController(
      authAction,
      controllerComponents,
      stage,
      runtime,
      permissionsService
    ),
    new CampaignsController(
      authAction,
      controllerComponents,
      stage,
      runtime,
      dynamoTestsService,
      dynamoCampaignsService
    ),
    new BannerDesignsController(
      authAction,
      controllerComponents,
      stage,
      runtime,
      dynamoBannerDesigns,
      dynamoTestsService,
      dynamoArchivedBannerDesigns,
      chatService
    ),
    new CapiController(authAction, capiService),
    new NewslettersController(authAction, newslettersService),
    new AppsMeteringSwitchesController(authAction, controllerComponents, stage, runtime),
    new DefaultPromosController(authAction, controllerComponents, stage, runtime),
    new SuperModeController(authAction, controllerComponents, stage, runtime, dynamoSuperModeService),
    new BanditDataController(authAction, controllerComponents, stage, runtime, dynamoBanditData, ltv3Service),
    new ChannelTestsAuditController(authAction, controllerComponents, stage, runtime, dynamoTestsAuditService),
    assets,
    new SupportLandingPageController(
      authAction,
      controllerComponents,
      stage,
      runtime,
      dynamoTestsService,
      dynamoArchivedChannelTests,
      dynamoTestsAuditService,
      permissionsService
    ),
    new CheckoutNudgeController(
      authAction,
      controllerComponents,
      stage,
      runtime,
      dynamoTestsService,
      dynamoArchivedChannelTests,
      dynamoTestsAuditService,
      permissionsService
    ),
    new Inline1TestsController(
      authAction,
      controllerComponents,
      stage,
      runtime,
      dynamoTestsService,
      dynamoArchivedChannelTests,
      dynamoTestsAuditService,
      permissionsService,
      inline1AnalyticsService
    ),
    new PromoCampaignsController(
      authAction,
      controllerComponents,
      stage,
      runtime,
      dynamoPromoCampaignsService,
      permissionsService
    ),
    new PromosController(
      authAction,
      controllerComponents,
      stage,
      runtime,
      dynamoPromosService,
      permissionsService
    ),
    new ProductCatalogController(
      authAction,
      controllerComponents,
      runtime,
      productCatalogCache
    ),
    new CountryController(
      authAction,
      controllerComponents
    ),
    new AccessManagementController(authAction, controllerComponents, stage, runtime, permissionsService),
    new StudentLandingPageController(
      authAction,
      controllerComponents,
      stage,
      runtime,
      dynamoTestsService,
      dynamoArchivedChannelTests,
      dynamoTestsAuditService,
      permissionsService
    ),
    new OneTimeCheckoutController(
      authAction,
      controllerComponents,
      stage,
      runtime,
      dynamoTestsService,
      dynamoArchivedChannelTests,
      dynamoTestsAuditService,
      permissionsService
    ),
    new DefaultChoiceCardsController(
      authAction,
      controllerComponents,
      stage,
      runtime,
      permissionsService
    ),
    new SlotSpendController(
      authAction,
      controllerComponents,
      stage,
      runtime,
      dynamoSlotSpend
    )
  )
}
