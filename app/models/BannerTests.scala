package models

import io.circe.Codec
import io.circe.derivation.{Configuration, ConfiguredCodec, ConfiguredEnumCodec}
import models.Methodology.defaultMethodologies

case class BannerUI(designName: String) derives Codec.AsObject

sealed trait BannerStepMode derives ConfiguredEnumCodec

object BannerStepMode {
  case object OneStep extends BannerStepMode
  case object TwoStep extends BannerStepMode
  case object TwoStepIfAllowed extends BannerStepMode

  given Configuration = Configuration.default
}

case class BannerContent(
    heading: Option[String],
    paragraphs: Option[List[String]],
    messageText: Option[String],
    highlightedText: Option[String],
    cta: Option[Cta],
    secondaryCta: Option[SecondaryCta]
) derives Codec.AsObject

case class BannerVariant(
    name: String,
    template: BannerUI,
    bannerContent: Option[BannerContent],
    mobileBannerContent: Option[BannerContent],
    separateArticleCount: Option[Boolean],
    separateArticleCountSettings: Option[SeparateArticleCount],
    tickerSettings: Option[TickerSettings] = None,
    choiceCardsSettings: Option[ChoiceCardsSettings],
    promoCodes: List[String] = Nil,
    isCollapsible: Option[Boolean] = None,
    bannerStepMode: Option[BannerStepMode] = None
) derives ConfiguredCodec

object BannerVariant {
  given Configuration = Configuration.default.withDefaults
}

case class BannerTestDeploySchedule(daysBetween: Int) derives Codec.AsObject

case class NewsletterBannerImage(
    desktop: String,
    mobile: String,
    tablet: Option[String]
) derives Codec.AsObject

case class NewsletterBannerData(
    identityName: String,
    image: Option[NewsletterBannerImage],
    altText: Option[String]
) derives Codec.AsObject

case class BannerTest(
    name: String,
    channel: Option[Channel],
    status: Option[Status],
    lockStatus: Option[LockStatus],
    priority: Option[Int],
    nickname: Option[String],
    userCohort: UserCohort,
    locations: List[Region] = Nil,
    regionTargeting: Option[RegionTargeting] = None,
    contextTargeting: PageContextTargeting = PageContextTargeting(Nil, Nil, Nil, Nil),
    variants: List[BannerVariant],
    articlesViewedSettings: Option[ArticlesViewedSettings] = None,
    controlProportionSettings: Option[ControlProportionSettings] = None,
    deviceType: Option[DeviceType] = None,
    campaignName: Option[String] = Some("NOT_IN_CAMPAIGN"),
    signedInStatus: Option[SignedInStatus] = Some(SignedInStatus.All),
    consentStatus: Option[ConsentStatus] = Some(ConsentStatus.All),
    deploySchedule: Option[BannerTestDeploySchedule] = None,
    methodologies: List[Methodology] = defaultMethodologies,
    frontsOnly: Option[Boolean] = None,
    mParticleAudience: Option[Int] = None,
    mParticleExcludeAudience: Option[Int] = None,
    scheduler: Option[Scheduler] = None,
    mParticleTemplates: Option[List[String]],
    isNewsletterBanner: Option[Boolean] = None,
    newsletterBannerData: Option[NewsletterBannerData] = None
) extends ChannelTest[BannerTest] derives ConfiguredCodec {

  override def withChannel(channel: Channel): BannerTest =
    this.copy(channel = Some(channel))
  override def withPriority(priority: Int): BannerTest =
    this.copy(priority = Some(priority))

  override def validationErrors: List[String] = {
    if (!isNewsletterBanner.contains(true)) Nil
    else {
      val image = newsletterBannerData.flatMap(_.image)
      List(
        Option.when(!newsletterBannerData.exists(_.identityName.trim.nonEmpty))("newsletterBannerData.identityName"),
        Option.when(!image.exists(_.desktop.trim.nonEmpty))("newsletterBannerData.image.desktop"),
        Option.when(!image.exists(_.mobile.trim.nonEmpty))("newsletterBannerData.image.mobile")
      ).flatten
    }
  }
}

object BannerTest {
  given Configuration = Configuration.default.withDefaults
}
