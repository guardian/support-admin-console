package models

import io.circe.{CursorOp, Encoder, Json}
import io.circe.parser.{decode, parse}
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

}
