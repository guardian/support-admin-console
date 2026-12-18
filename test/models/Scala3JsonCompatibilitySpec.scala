package models

import io.circe.{CursorOp, Json}
import io.circe.syntax._
import io.circe.parser.parse
import models.BannerDesignVisual.Newsletter.NewsletterBannerDesignColours
import models.promos.ProductCatalog.{BillingPeriod, GuardianWeeklyRatePlans, Pricing, ProductDetails, RatePlan}
import org.scalatest.EitherValues
import org.scalatest.flatspec.AnyFlatSpec
import org.scalatest.matchers.should.Matchers

class Scala3JsonCompatibilitySpec extends AnyFlatSpec with Matchers with EitherValues {
  "configured banner visual codecs" should "preserve the kind discriminator and image fields" in {
    val expected = parse(
      """{"kind":"Image","mobileUrl":"mobile","tabletUrl":"tablet","desktopUrl":"desktop","altText":"alt"}"""
    ).value

    val visual = expected.as[BannerDesignVisual].value

    visual.asJson shouldBe expected
  }

  "configured choice card codecs" should "round-trip opacity values" in {
    val expected = parse(
      """{"kind":"ChoiceCards","buttonOpacity":0.8,"buttonSelectOpacity":0.95}"""
    ).value

    val visual = expected.as[BannerDesignVisual].value
    val encoded = visual.asJson

    encoded.hcursor.get[Double]("buttonOpacity").value shouldBe 0.8
    encoded.hcursor.get[Double]("buttonSelectOpacity").value shouldBe 0.95
  }

  it should "decode legacy visuals without opacity fields" in {
    val expected = parse("""{"kind":"ChoiceCards"}""").value

    expected.as[BannerDesignVisual].value match {
      case choiceCards: BannerDesignVisual.ChoiceCards =>
        choiceCards.buttonOpacity shouldBe None
        choiceCards.buttonSelectOpacity shouldBe None
      case _ => fail("Expected a ChoiceCards visual")
    }
  }

  "newsletter visual codecs" should "preserve flat newsletter colours and the kind discriminator" in {
    val colour = """{"r":"05","g":"29","b":"62","kind":"hex"}"""
    val expected = parse(s"""{"kind":"Newsletter","divider":$colour,"actionColor":$colour}""").value

    val visual = expected.as[BannerDesignVisual].value

    visual shouldBe a[BannerDesignVisual.Newsletter]
    visual.asJson.deepDropNullValues shouldBe expected
    parse("""{"kind":"Newsletter"}""").value.as[BannerDesignVisual].isRight shouldBe true
    parse("""{"kind":"Newsletter","divider":"invalid"}""").value.as[BannerDesignVisual].isLeft shouldBe true
  }

  "banner design codecs" should "round-trip nested colours and enum values" in {
    val colour = HexColour("1", "2", "3", "rgb")
    val cta = CtaDesign(CtaStateDesign(colour, colour, None))
    val colours = BannerDesignColours(
      basic = BannerDesignBasicColours(colour, colour, colour, colour, colour),
      highlightedText = BannerDesignHighlightedTextColours(colour, colour),
      primaryCta = cta,
      secondaryCta = cta,
      closeButton = cta,
      ticker = TickerDesign(colour, colour, Some(colour), Some(colour), Some(colour))
    )
    val design = BannerDesign(
      name = "sample",
      style = None,
      colourTheme = None,
      status = BannerDesignStatus.Live,
      visual = None,
      headerImage = None,
      colours = colours,
      lockStatus = None,
      fonts = None
    )

    val encoded = design.asJson

    encoded.as[BannerDesign].value shouldBe design
    encoded.hcursor.get[String]("status").value shouldBe "Live"
    encoded.hcursor.downField("colours").downField("newsletterBanner").succeeded shouldBe false
  }

  it should "preserve newsletter visual colours separately from shared design colours" in {
    val colour = """{"r":"05","g":"29","b":"62","kind":"hex"}"""
    val json = parse(s"""{"kind":"Newsletter","actionColor":$colour,"divider":$colour}""").value
    val newsletterVisual = json.as[BannerDesignVisual].value

    val hex = HexColour("05", "29", "62", "hex")
    val cta = CtaDesign(CtaStateDesign(hex, hex, None))
    val design = BannerDesign(
      name = "newsletter",
      style = None,
      colourTheme = Some("newsletter-stakes"),
      status = BannerDesignStatus.Draft,
      visual = Some(newsletterVisual),
      headerImage = None,
      colours = NewsletterBannerDesignColours(
        BannerDesignBasicColours(hex, hex, hex, hex, hex),
        cta
      ),
      lockStatus = None,
      fonts = None
    )
    val encoded = design.asJson
    encoded.hcursor.downField("visual").focus.map(_.deepDropNullValues) shouldBe Some(json)
    encoded.hcursor.downField("visual").downField("colours").succeeded shouldBe false
    encoded.hcursor.downField("colours").downField("newsletterBanner").succeeded shouldBe false
    encoded.as[BannerDesign].value shouldBe design

    val withoutVisual = encoded.mapObject(_.add("visual", Json.Null))
    withoutVisual.as[BannerDesign].value.colours shouldBe design.colours
    List(
      """{"kind":"ChoiceCards"}""",
      """{"kind":"Image","mobileUrl":"mobile","tabletUrl":"tablet","desktopUrl":"desktop","altText":"alt"}"""
    ).foreach { visual =>
      val visualJson = parse(visual).value
      val decoded = encoded.mapObject(_.add("visual", visualJson)).as[BannerDesign].value
      decoded.visual shouldBe Some(visualJson.as[BannerDesignVisual].value)
      decoded.colours shouldBe design.colours
    }
  }

  it should "use the standard schema when standard colour fields are present" in {
    val colour = """{"r":"05","g":"29","b":"62","kind":"hex"}"""
    val basic =
      s"""{"background":$colour,"bodyText":$colour,"headerText":$colour,"articleCountText":$colour,"logo":$colour}"""
    val cta = s"""{"default":{"text":$colour,"background":$colour,"border":null}}"""
    val newsletter = parse(s"""{"basic":$basic,"closeButton":$cta}""").value
    val standardFields = parse(
      s"""{"highlightedText":{"text":$colour,"highlight":$colour},"primaryCta":$cta,"secondaryCta":$cta,"ticker":{"filledProgress":$colour,"progressBarBackground":$colour,"headlineColour":$colour,"totalColour":$colour,"goalColour":$colour}}"""
    ).value
    val standard = newsletter.deepMerge(standardFields)
    val mixed = standard.mapObject(_.add("newsletterBanner", Json.obj()))

    val newsletterDecoded = newsletter.as[DesignColours].value
    newsletterDecoded shouldBe a[NewsletterBannerDesignColours]
    newsletterDecoded.asJson shouldBe newsletter
    val decoded = standard.as[DesignColours].value
    decoded shouldBe a[BannerDesignColours]
    decoded.asJson shouldBe standard
    mixed.as[DesignColours].value.asJson shouldBe standard
    mixed.as[BannerDesignColours].value.asJson shouldBe standard
    standard.mapObject(_.add("newsletterBanner", Json.Null)).as[BannerDesignColours].value.asJson shouldBe standard

    val malformedTicker = mixed.mapObject(_.add("ticker", Json.Null))
    malformedTicker.as[DesignColours].swap.value.history should contain(CursorOp.DownField("ticker"))

    List("highlightedText", "primaryCta", "secondaryCta", "ticker").foreach { field =>
      val malformed = standard.mapObject(_.add(field, Json.Null))
      malformed.as[DesignColours].isLeft shouldBe true

      val incomplete = newsletter.mapObject(_.add(field, Json.Null))
      incomplete.as[DesignColours].isLeft shouldBe true
    }
  }

  "configured choice card codecs" should "preserve product discriminators and enum values" in {
    val expected = parse(
      """{"choiceCards":[{"product":{"supportTier":"Contribution","ratePlan":"Monthly"},"label":"Monthly support","benefitsLabel":null,"benefits":[],"pill":null,"isDefault":true,"destination":"LandingPage","destinationTest":null}]}"""
    ).value

    val settings = expected.as[ChoiceCardsSettings].value

    settings.asJson shouldBe expected
  }

  "choice card rate plan codecs" should "round-trip Monthly and Annual using their existing JSON values" in {
    val monthly: ChoiceCardsSettings.RatePlan = ChoiceCardsSettings.RatePlan.Monthly
    val annual: ChoiceCardsSettings.RatePlan = ChoiceCardsSettings.RatePlan.Annual

    monthly.asJson.noSpaces.shouldBe("\"Monthly\"")
    annual.asJson.noSpaces.shouldBe("\"Annual\"")
    parse(monthly.asJson.noSpaces).value.as[ChoiceCardsSettings.RatePlan].value.shouldBe(monthly)
    parse(annual.asJson.noSpaces).value.as[ChoiceCardsSettings.RatePlan].value.shouldBe(annual)
  }

  "support landing page codecs" should "retain defaults for omitted optional product fields" in {
    val expected = parse(
      """{"Contribution":{"title":"One-off","benefits":[],"cta":{"copy":"Contribute"}},"SupporterPlus":{"title":"All-access","benefits":[],"cta":{"copy":"Subscribe"}}}"""
    ).value

    val products = expected.as[Products].value

    products.DigitalSubscription shouldBe None
    products.Contribution.titlePill shouldBe None
    products.SupporterPlus.billingPeriodsCopy shouldBe None
  }

  "ticker settings codecs" should "apply the default goal copy when decoding older channel tests" in {
    val expected = parse(
      """{"name":"CONTROL","heading":null,"paragraphs":[],"tickerSettings":{"currencySymbol":"£","copy":{"countLabel":"supporters"},"name":"global"},"cta":null,"secondaryCta":null,"separateArticleCount":null,"showChoiceCards":null,"choiceCardsSettings":null,"bylineWithImage":null,"defaultChoiceCardFrequency":null,"showSignInLink":null,"newsletterSignup":null}"""
    ).value

    val variant = expected.as[EpicVariant].value

    variant.tickerSettings.map(_.copy.goalCopy) shouldBe Some("goal")
    variant.asJson.hcursor
      .downField("tickerSettings")
      .downField("copy")
      .get[String]("goalCopy")
      .value shouldBe "goal"
  }

  "product catalog codecs" should "retain currency defaults and billing period enum values" in {
    val pricing = parse("""{"GBP":12}""").value.as[Pricing].value
    val billingPeriod = parse(""""Month"""").value.as[BillingPeriod].value
    val ratePlan = parse("""{"billingPeriod":"Month","id":"monthly","pricing":{"GBP":12}}""").value
      .as[RatePlan]
      .value
    val month: BillingPeriod = BillingPeriod.Month

    pricing shouldBe Pricing(GBP = Some(12.0))
    billingPeriod shouldBe BillingPeriod.Month
    ratePlan shouldBe RatePlan(BillingPeriod.Month, "monthly", pricing)
    month.asJson.noSpaces.shouldBe("\"Month\"")
  }

  "product details codecs" should "retain the customer name and rate plan fields" in {
    val ratePlan = RatePlan(BillingPeriod.Month, "monthly", Pricing(GBP = Some(12.0)))
    val weeklyRatePlans = GuardianWeeklyRatePlans(
      Annual = None,
      AnnualPlus = None,
      Monthly = Some(ratePlan),
      MonthlyPlus = None,
      Quarterly = None,
      QuarterlyPlus = None,
      OneYearGift = None,
      ThreeMonthGift = None
    )
    val details = new ProductDetails[GuardianWeeklyRatePlans] {
      override val customerFacingName: String = "Weekly support"
      override val ratePlans: GuardianWeeklyRatePlans = weeklyRatePlans
    }

    val encoded = details.asJson
    val decoded = encoded.as[ProductDetails[GuardianWeeklyRatePlans]].value

    decoded.customerFacingName shouldBe "Weekly support"
    decoded.ratePlans shouldBe weeklyRatePlans
  }
}
