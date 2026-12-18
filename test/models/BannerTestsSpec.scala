package models

import io.circe.Encoder
import io.circe.parser.decode
import org.scalatest.EitherValues
import org.scalatest.flatspec.AnyFlatSpec
import org.scalatest.matchers.should.Matchers

class BannerTestsSpec extends AnyFlatSpec with Matchers with EitherValues {
  private val bannerTestJson =
    """
      |{
      |  "name": "audience-test",
      |  "userCohort": "Everyone",
      |  "variants": [],
      |  "mParticleExcludeAudience": 123
      |}
      |""".stripMargin

  "BannerTest codec" should "decode the exclusion audience ID" in {
    decode[BannerTest](bannerTestJson).value.mParticleExcludeAudience shouldBe Some(123)
  }

  it should "decode older banner tests without an exclusion audience ID" in {
    val legacyJson = bannerTestJson.replace(",\n  \"mParticleExcludeAudience\": 123", "")

    decode[BannerTest](legacyJson).value.mParticleExcludeAudience shouldBe None
  }

  it should "round-trip the exclusion audience ID" in {
    val decoded = decode[BannerTest](bannerTestJson).value
    val encoded = Encoder[BannerTest].apply(decoded)
    val redecoded = decode[BannerTest](encoded.noSpaces).value

    redecoded.mParticleExcludeAudience shouldBe Some(123)
  }

  "Newsletter banner validation" should "require a newsletter and desktop and mobile images" in {
    val test = decode[BannerTest](bannerTestJson).value.copy(isNewsletterBanner = Some(true))

    test.validationErrors shouldBe List(
      "newsletterBannerData.identityName",
      "newsletterBannerData.image.desktop",
      "newsletterBannerData.image.mobile"
    )
    val incomplete = test.copy(newsletterBannerData =
      Some(
        NewsletterBannerData(
          " ",
          Some(NewsletterBannerImage("", "  ", None)),
          None
        )
      )
    )
    incomplete.validationErrors shouldBe test.validationErrors

    val missingMobile = test.copy(newsletterBannerData =
      Some(
        NewsletterBannerData(
          "daily",
          Some(NewsletterBannerImage("https://example.com/desktop.jpg", "", None)),
          None
        )
      )
    )
    missingMobile.validationErrors shouldBe List("newsletterBannerData.image.mobile")
  }

  it should "accept complete newsletter data and not require optional fields" in {
    val test = decode[BannerTest](bannerTestJson).value.copy(
      isNewsletterBanner = Some(true),
      newsletterBannerData = Some(
        NewsletterBannerData(
          "daily",
          Some(NewsletterBannerImage("https://example.com/desktop.jpg", "https://example.com/mobile.jpg", None)),
          None
        )
      )
    )

    test.validationErrors shouldBe Nil
  }

  it should "not require newsletter data for other banners" in {
    val test = decode[BannerTest](bannerTestJson).value

    test.validationErrors shouldBe Nil
    test.copy(isNewsletterBanner = Some(false)).validationErrors shouldBe Nil
  }
}
