package controllers

import actions.{AuthAndPermissionActions, PermissionAction}
import com.gu.googleauth.AuthAction
import io.circe.generic.auto._
import io.circe.syntax._
import models.{Channel, Inline1Test}
import play.api.libs.circe.Circe
import play.api.mvc.{Action, ActionBuilder, AnyContent, ControllerComponents, Result}
import services.UserPermissions.Permission
import services.{
  BigQueryService,
  DynamoArchivedChannelTests,
  DynamoChannelTests,
  DynamoChannelTestsAudit,
  DynamoPermissionsCache
}
import utils.Circe.noNulls
import zio.{Unsafe, ZIO}

import scala.concurrent.{ExecutionContext, Future}

object Inline1TestsController {
  val name = "inline1-tests"
}

class Inline1TestsController(
    authAction: ActionBuilder[AuthAction.UserIdentityRequest, AnyContent],
    components: ControllerComponents,
    stage: String,
    runtime: zio.Runtime[Any],
    dynamoTests: DynamoChannelTests,
    dynamoArchivedTests: DynamoArchivedChannelTests,
    dynamoTestsAudit: DynamoChannelTestsAudit,
    permissionsService: DynamoPermissionsCache,
    bigQueryService: BigQueryService
)(implicit executionContext: ExecutionContext)
    extends ChannelTestsController[Inline1Test](
      new AuthAndPermissionActions(
        authAction,
        // all users have read access
        readPermissionAction = None,
        // users must have write access to make changes
        writePermissionAction = Some(
          new PermissionAction(
            page = Inline1TestsController.name,
            requiredPermission = Permission.Write,
            permissionsService,
            components.parsers,
            executionContext
          )
        )
      ),
      components,
      stage,
      lockFileName = Inline1TestsController.name,
      channel = Channel.Inline1,
      runtime = runtime,
      dynamoTests,
      dynamoArchivedTests,
      dynamoTestsAudit
    )
    with Circe {

  private def run(f: => ZIO[Any, Throwable, Result]): Future[Result] =
    Unsafe.unsafe { implicit unsafe =>
      runtime.unsafe.runToFuture {
        f.catchAll { error =>
          logger.error("Unable to load Inline1 performance data", error)
          ZIO.succeed(
            InternalServerError("Unable to load Inline1 performance data. Check the BigQuery table configuration.")
          )
        }
      }
    }

  def getPerformance(testName: String): Action[AnyContent] = authAction.async { _ =>
    run {
      bigQueryService
        .getInline1PerformanceData(testName, Channel.Inline1.toString, stage.toLowerCase)
        .map(samples => Ok(noNulls(samples.asJson)))
    }
  }
}
