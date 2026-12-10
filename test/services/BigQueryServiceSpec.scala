package services

import com.google.cloud.bigquery.{QueryParameterValue, TableResult}
import org.scalatest.flatspec.AnyFlatSpec
import org.scalatest.matchers.should.Matchers
import zio.{Unsafe, ZIO}

class BigQueryServiceSpec extends AnyFlatSpec with Matchers {
  // Query execution is overridden, so these regression tests never contact BigQuery.
  private class RecordingBigQueryService extends BigQueryService(null) {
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

  private def execute[A](effect: ZIO[Any, BigQueryError, A]): Unit =
    Unsafe.unsafe { implicit unsafe =>
      zio.Runtime.default.unsafe.run(effect.either).getOrThrowFiberFailure()
      ()
    }

  "buildQuery" should "use a named parameter for the test name" in {
    val sql = BigQueryService.buildQuery("Epic").toOption.get
    sql should include("ab.name = @testName")
    sql should include("ACQUISITIONS_EPIC")
  }

  it should "return an error for an unknown channel" in {
    BigQueryService.buildQuery("x' OR '1'='1").isLeft shouldBe true
  }

  it should "use the Inline1 slot spend query and warehouse channel" in {
    val sql = BigQueryService.buildQuery("Inline1").toOption.get
    sql shouldBe Inline1PerformanceData.query
    sql should include("channel = @channel")
    sql should not include "fact_holding_acquisition"
  }

  "getLTV3Data" should "keep the existing table, channel mapping and parameters for every supported channel" in {
    val channels = Map(
      "Epic" -> "ACQUISITIONS_EPIC",
      "Banner1" -> "ACQUISITIONS_ENGAGEMENT_BANNER",
      "Banner2" -> "ACQUISITIONS_SUBSCRIPTIONS_BANNER"
    )

    channels.foreach { case (channel, componentType) =>
      val service = new RecordingBigQueryService
      execute(service.getLTV3Data("existing-test", channel, "prod"))

      val (sql, testName, parameters) = service.recordedQuery.get
      sql shouldBe BigQueryService.buildQuery(channel).toOption.get
      sql should include("`datatech-platform-prod.reader_revenue.fact_holding_acquisition`")
      sql should include(s"component_type ='$componentType'")
      sql should include("ab.name = @testName")
      sql should not include "slot_spend_hourly"
      testName shouldBe "existing-test"
      parameters shouldBe empty
    }
  }

  it should "reject Inline1 because it has a different result schema" in {
    val service = new RecordingBigQueryService
    execute(service.getLTV3Data("inline1-test", "Inline1", "prod"))
    service.recordedQuery shouldBe empty
  }

  "getInline1PerformanceData" should "use the Inline1 query selected by buildQuery" in {
    val service = new RecordingBigQueryService
    val testName = "inline1-test' OR '1'='1"
    execute(service.getInline1PerformanceData(testName, "Inline1", "prod"))

    val (sql, boundTestName, parameters) = service.recordedQuery.get
    sql shouldBe Inline1PerformanceData.query
    sql should include("`datatech-platform-prod.intermediate.slot_spend_hourly`")
    sql should not include "fact_holding_acquisition"
    sql should not include testName
    boundTestName shouldBe testName
    parameters shouldBe Map(
      "channel" -> QueryParameterValue.string(Inline1PerformanceData.warehouseChannel)
    )
  }

  it should "reject non-Inline1 channels before query execution" in {
    val service = new RecordingBigQueryService
    execute(service.getInline1PerformanceData("epic-test", "Epic", "prod"))
    service.recordedQuery shouldBe empty
  }
}
