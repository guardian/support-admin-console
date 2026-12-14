package services

import com.google.cloud.bigquery.{BigQuery, FieldValueList, TableResult}
import models.BigQueryInline1AnalyticsResult
import zio.ZIO

import scala.jdk.CollectionConverters._

class Inline1AnalyticsService(bigQuery: BigQuery) extends BigQueryService(bigQuery) {
  private def toBigQueryInline1AnalyticsResult(row: FieldValueList): BigQueryInline1AnalyticsResult = {
    val bigQueryResult = Inline1AnalyticsService.fromRow(row)
    logger.debug(bigQueryResult.toString)
    bigQueryResult
  }

  private def getBigQueryInline1AnalyticsResult(result: TableResult): List[BigQueryInline1AnalyticsResult] = {
    result.iterateAll().asScala.map(toBigQueryInline1AnalyticsResult).toList
  }

  def getInline1AnalyticsData(
      testName: String,
      stage: String
  ): ZIO[Any, BigQueryError, List[BigQueryInline1AnalyticsResult]] = {
    logger.info(s"Running Inline1 analytics query for test '$testName' in '$stage'")
    runQuery(Inline1AnalyticsService.query, testName)
      .map(result => getBigQueryInline1AnalyticsResult(result))
  }
}

object Inline1AnalyticsService {

  val query: String = """SELECT
    date_hour,
    channel,
    test_name,
    SUM(COALESCE(views, 0)) AS views,
    SUM(COALESCE(total_spend, 0)) AS total_spend
  FROM `datatech-platform-prod.intermediate.slot_spend_hourly`
  WHERE test_name = @testName
    AND channel = 'ACQUISITIONS_INLINE'
  GROUP BY 1,2,3
  ORDER BY 1
  """

  def fromRow(row: FieldValueList): BigQueryInline1AnalyticsResult =
    BigQueryInline1AnalyticsResult(
      dateHour = row.get("date_hour").getStringValue,
      channel = row.get("channel").getStringValue,
      testName = row.get("test_name").getStringValue,
      views = row.get("views").getStringValue,
      totalSpend = row.get("total_spend").getStringValue
    )
}
