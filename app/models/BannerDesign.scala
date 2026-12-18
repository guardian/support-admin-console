package models

import io.circe.derivation.{Configuration, ConfiguredCodec, ConfiguredEnumCodec}
import io.circe.{Decoder, Encoder}

sealed trait BannerDesignStatus derives ConfiguredEnumCodec

object BannerDesignStatus {
  case object Live extends BannerDesignStatus

  case object Draft extends BannerDesignStatus

  given Configuration = Configuration.default
}

case class HeaderImage(
    mobileUrl: String,
    tabletUrl: String,
    desktopUrl: String,
    altText: String
)

sealed trait FontSize derives ConfiguredEnumCodec
object FontSize {
  case object small extends FontSize
  case object medium extends FontSize
  case object large extends FontSize

  given Configuration = Configuration.default
}
case class Font(size: FontSize)
case class Fonts(heading: Font)

sealed trait BannerDesignVisual derives ConfiguredCodec
object BannerDesignVisual {
  case class Image(
      kind: String = "Image",
      mobileUrl: String,
      tabletUrl: String,
      desktopUrl: String,
      altText: String
  ) extends BannerDesignVisual

  case class ChoiceCards(
      kind: String = "ChoiceCards",
      buttonColour: Option[HexColour],
      buttonTextColour: Option[HexColour],
      buttonBorderColour: Option[HexColour],
      buttonSelectColour: Option[HexColour],
      buttonSelectTextColour: Option[HexColour],
      buttonSelectBorderColour: Option[HexColour],
      buttonSelectMarkerColour: Option[HexColour],
      pillTextColour: Option[HexColour],
      pillBackgroundColour: Option[HexColour],
      buttonOpacity: Option[Double] = None,
      buttonSelectOpacity: Option[Double] = None
  ) extends BannerDesignVisual

  case class Newsletter(kind: String = "Newsletter") extends BannerDesignVisual

  object Newsletter {
    case class NewsletterBannerDesignColours(
        basic: BannerDesignBasicColours,
        newsletterBanner: NewsletterBannerDesignColours.Colours,
        closeButton: CtaDesign
    ) extends DesignColours

    object NewsletterBannerDesignColours {
      case class Colours(
          divider: Option[HexColour],
          actionColor: Option[HexColour],
          frequencyIconColor: Option[HexColour],
          emailInputTextColor: Option[HexColour],
          emailInputBackgroundColor: Option[HexColour],
          emailInputBorderColor: Option[HexColour],
          signupButtonBackgroundColor: Option[HexColour],
          signupButtonTextColor: Option[HexColour],
          errorColor: Option[HexColour],
          privacyTextColor: Option[HexColour],
          borderColor: Option[HexColour],
          toggleActiveColor: Option[HexColour],
          successIconColor: Option[HexColour],
          browseButtonColor: Option[HexColour]
      )

      object Colours {
        implicit val encoder: Encoder.AsObject[Colours] =
          io.circe.generic.semiauto
            .deriveEncoder[Colours]
            .mapJsonObject(_.filter { case (_, value) => !value.isNull })
        implicit val decoder: Decoder[Colours] = io.circe.generic.semiauto.deriveDecoder[Colours]
      }
    }
  }

  given Configuration = Configuration.default.withDiscriminator("kind")
}

case class HexColour(
    r: String,
    g: String,
    b: String,
    kind: String
)

object HexColour {
  implicit val encoder: Encoder[HexColour] = io.circe.generic.semiauto.deriveEncoder[HexColour]
  implicit val decoder: Decoder[HexColour] = io.circe.generic.semiauto.deriveDecoder[HexColour]
}

case class BannerDesignBasicColours(
    background: HexColour,
    bodyText: HexColour,
    headerText: HexColour,
    articleCountText: HexColour,
    logo: HexColour
)

case class BannerDesignHighlightedTextColours(
    text: HexColour,
    highlight: HexColour
)

case class CtaStateDesign(
    text: HexColour,
    background: HexColour,
    border: Option[HexColour]
)

object CtaStateDesign {
  implicit val encoder: Encoder[CtaStateDesign] = io.circe.generic.semiauto.deriveEncoder[CtaStateDesign]
  implicit val decoder: Decoder[CtaStateDesign] = io.circe.generic.semiauto.deriveDecoder[CtaStateDesign]
}

case class CtaDesign(
    default: CtaStateDesign
)

object CtaDesign {
  implicit val encoder: Encoder[CtaDesign] = io.circe.generic.semiauto.deriveEncoder[CtaDesign]
  implicit val decoder: Decoder[CtaDesign] = io.circe.generic.semiauto.deriveDecoder[CtaDesign]
}

case class TickerDesign(
    filledProgress: HexColour,
    progressBarBackground: HexColour,
    headlineColour: Option[HexColour], // new
    totalColour: Option[HexColour], // new
    goalColour: Option[HexColour] // new
)

object TickerDesign {
  import io.circe.generic.auto._
  implicit val encoder: Encoder[TickerDesign] = io.circe.generic.semiauto.deriveEncoder[TickerDesign]

  // Modify the Decoder to use existing values for the new fields
  private val normalDecoder: Decoder[TickerDesign] = io.circe.generic.semiauto.deriveDecoder[TickerDesign]
  implicit val decoder: Decoder[TickerDesign] = normalDecoder.map(design => {
    val headlineColour = design.headlineColour.getOrElse(design.filledProgress)
    val totalColour = design.totalColour.getOrElse(design.filledProgress)
    val goalColour = design.goalColour.getOrElse(design.filledProgress)
    design.copy(headlineColour = Some(headlineColour), totalColour = Some(totalColour), goalColour = Some(goalColour))
  })
}

sealed trait DesignColours

case class BannerDesignColours(
    basic: BannerDesignBasicColours,
    highlightedText: BannerDesignHighlightedTextColours,
    primaryCta: CtaDesign,
    secondaryCta: CtaDesign,
    closeButton: CtaDesign,
    ticker: TickerDesign
) extends DesignColours

object BannerDesignColours {
  import io.circe.generic.auto._

  implicit val encoder: Encoder.AsObject[BannerDesignColours] =
    io.circe.generic.semiauto.deriveEncoder[BannerDesignColours]
  implicit val decoder: Decoder[BannerDesignColours] =
    io.circe.generic.semiauto.deriveDecoder[BannerDesignColours]
}

object DesignColours {
  import io.circe.generic.auto._
  import BannerDesignVisual.Newsletter.NewsletterBannerDesignColours

  private val newsletterEncoder: Encoder.AsObject[NewsletterBannerDesignColours] =
    io.circe.generic.semiauto.deriveEncoder[NewsletterBannerDesignColours]
  private val newsletterDecoder: Decoder[NewsletterBannerDesignColours] =
    io.circe.generic.semiauto.deriveDecoder[NewsletterBannerDesignColours]

  implicit val encoder: Encoder[DesignColours] = Encoder.instance {
    case colours: BannerDesignColours           => BannerDesignColours.encoder(colours)
    case colours: NewsletterBannerDesignColours => newsletterEncoder(colours)
  }
  implicit val decoder: Decoder[DesignColours] = Decoder.instance { cursor =>
    val standardFields = List("highlightedText", "primaryCta", "secondaryCta", "ticker")
    if (standardFields.exists(field => cursor.downField(field).succeeded))
      BannerDesignColours.decoder(cursor).map(identity[DesignColours])
    else
      newsletterDecoder(cursor).map(identity[DesignColours])
  }
}

case class BannerDesign(
    name: String,
    style: Option[String],
    colourTheme: Option[String],
    status: BannerDesignStatus,
    visual: Option[BannerDesignVisual],
    headerImage: Option[HeaderImage],
    colours: DesignColours,
    lockStatus: Option[LockStatus],
    fonts: Option[Fonts]
)

object BannerDesign {
  import io.circe.generic.auto._

  implicit val encoder: Encoder[BannerDesign] = io.circe.generic.semiauto.deriveEncoder[BannerDesign]
  implicit val decoder: Decoder[BannerDesign] = io.circe.generic.semiauto.deriveDecoder[BannerDesign]
}
