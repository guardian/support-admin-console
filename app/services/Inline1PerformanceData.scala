package services

import com.google.cloud.bigquery.FieldValueList
import models.BigQueryInline1PerformanceResult

object Inline1PerformanceData {
  val warehouseChannel: String = "ACQUISITIONS_INLINE"

  val query: String = """SELECT
    date_hour,
    channel,
    test_name,
    SUM(COALESCE(views, 0)) AS views,
    SUM(COALESCE(total_spend, 0)) AS total_spend
  FROM `datatech-platform-prod.intermediate.slot_spend_hourly`
  WHERE test_name = @testName
    AND channel = @channel
  GROUP BY 1,2,3
  ORDER BY 1
  """

  def fromRow(row: FieldValueList): BigQueryInline1PerformanceResult =
    BigQueryInline1PerformanceResult(
      dateHour = row.get("date_hour").getStringValue,
      channel = row.get("channel").getStringValue,
      testName = row.get("test_name").getStringValue,
      views = row.get("views").getStringValue,
      totalSpend = row.get("total_spend").getStringValue
    )
}
