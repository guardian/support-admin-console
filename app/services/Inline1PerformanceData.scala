package services

import com.google.cloud.bigquery.FieldValueList

case class Inline1PerformanceSample(timestamp: Long, impressions: Long, spend: Double)

object Inline1PerformanceData {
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

  def fromRow(row: FieldValueList): Inline1PerformanceSample =
    Inline1PerformanceSample(
      timestamp = row.get("timestamp").getLongValue,
      impressions = row.get("impressions").getLongValue,
      spend = row.get("spend").getDoubleValue
    )
}
