package services

import com.google.cloud.bigquery.{QueryParameterValue, TableResult}
import org.scalatest.flatspec.AnyFlatSpec
import org.scalatest.matchers.should.Matchers
import zio.{Unsafe, ZIO}

class BigQueryServiceSpec extends AnyFlatSpec with Matchers {
  // Query execution is overridden, so these tests never contact BigQuery.
  private trait RecordingQueries extends BigQueryService {
    var recordedQuery: Option[(String, String, Map[String, QueryParameterValue])] = None

    override def runQuery(
        queryString: String,
        testName: String,
        parameters: Map[String, QueryParameterValue]
    ): ZIO[Any, BigQueryError, TableResult] = {
      recordedQuery = Some((queryString, testName, parameters))
      ZIO.fail(BigQueryError("Query execution intentionally skipped by regression test"))
    }
  }

  private class RecordingLTV3Service extends LTV3Service(null) with RecordingQueries
  private class RecordingInline1AnalyticsService extends Inline1AnalyticsService(null) with RecordingQueries

  private def execute[A](effect: ZIO[Any, BigQueryError, A]): Unit =
    Unsafe.unsafe { implicit unsafe =>
      zio.Runtime.default.unsafe.run(effect.either).getOrThrowFiberFailure()
      ()
    }

  "LTV3Service.buildQuery" should "use a named parameter for the test name" in {
    val sql = LTV3Service.buildQuery("Epic").toOption.get
    sql should include("ab.name = @testName")
    sql should include("ACQUISITIONS_EPIC")
  }

  it should "reject unknown channels and Inline1 analytics" in {
    List("x' OR '1'='1", "Inline1").foreach { channel =>
      LTV3Service.buildQuery(channel).isLeft shouldBe true
    }
  }

  "getLTV3Data" should "keep the existing table, channel mapping and parameters for every supported channel" in {
    val channels = Map(
      "Epic" -> "ACQUISITIONS_EPIC",
      "Banner1" -> "ACQUISITIONS_ENGAGEMENT_BANNER",
      "Banner2" -> "ACQUISITIONS_SUBSCRIPTIONS_BANNER"
    )

    channels.foreach { case (channel, componentType) =>
      val service = new RecordingLTV3Service
      execute(service.getLTV3Data("existing-test", channel, "prod"))

      val (sql, testName, parameters) = service.recordedQuery.get
      sql shouldBe LTV3Service.buildQuery(channel).toOption.get
      sql should include("`datatech-platform-prod.reader_revenue.fact_holding_acquisition`")
      sql should include(s"component_type ='$componentType'")
      sql should include("ab.name = @testName")
      sql should not include "slot_spend_hourly"
      testName shouldBe "existing-test"
      parameters shouldBe empty
    }
  }

  it should "reject unsupported channels before query execution" in {
    List("Unknown", "Inline1").foreach { channel =>
      val service = new RecordingLTV3Service
      execute(service.getLTV3Data("unknown-test", channel, "prod"))
      service.recordedQuery shouldBe empty
    }
  }

  "getInline1AnalyticsData" should "use its own Inline1 query and bind the test name" in {
    val service = new RecordingInline1AnalyticsService
    val testName = "inline1-test' OR '1'='1"
    execute(service.getInline1AnalyticsData(testName, "prod"))

    val (sql, boundTestName, parameters) = service.recordedQuery.get
    sql shouldBe Inline1AnalyticsService.query
    sql should include("`datatech-platform-prod.intermediate.slot_spend_hourly`")
    sql should include("channel = 'ACQUISITIONS_INLINE'")
    sql should not include "fact_holding_acquisition"
    sql should not include testName
    boundTestName shouldBe testName
    parameters shouldBe empty
  }
}
