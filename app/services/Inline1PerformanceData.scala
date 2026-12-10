package services

import com.google.cloud.bigquery.FieldValueList
import models.BigQueryInline1PerformanceResult

object Inline1PerformanceData {
  val warehouseChannel: String = "ACQUISITIONS_INLINE"

  val query: String = """SELECT
    UNIX_MILLIS(TIMESTAMP_TRUNC(TIMESTAMP(date_hour), HOUR, 'UTC')) AS timestamp,
    SUM(COALESCE(views, 0)) AS impressions,
    SUM(COALESCE(total_spend, 0)) AS spend
  FROM `datatech-platform-prod.intermediate.slot_spend_hourly`
  WHERE test_name = @testName
    AND channel = @channel
  GROUP BY 1
  ORDER BY 1
  """

  def fromRow(row: FieldValueList): BigQueryInline1PerformanceResult =
    BigQueryInline1PerformanceResult(
      timestamp = row.get("timestamp").getLongValue,
      impressions = row.get("impressions").getLongValue,
      spend = row.get("spend").getDoubleValue
    )
}
