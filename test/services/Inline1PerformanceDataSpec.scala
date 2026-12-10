package services

import com.google.cloud.bigquery.{Field, FieldList, FieldValue, FieldValueList, StandardSQLTypeName}
import models.BigQueryInline1PerformanceResult
import org.scalatest.flatspec.AnyFlatSpec
import org.scalatest.matchers.should.Matchers

import scala.jdk.CollectionConverters._

class Inline1PerformanceDataSpec extends AnyFlatSpec with Matchers {
  private val warehouseChannel = "ACQUISITIONS_INLINE"

  "Inline1 performance query" should "use the slot spend table, named test parameter and supplied channel" in {
    val sql = Inline1PerformanceData.query(warehouseChannel)
    sql should include("`datatech-platform-prod.intermediate.slot_spend_hourly`")
    sql should include("test_name = @testName")
    sql should include(s"channel = '$warehouseChannel'")
    sql should not include "fact_holding_acquisition"
  }

  it should "return views and total spend grouped by date, channel and test" in {
    val sql = Inline1PerformanceData.query(warehouseChannel)
    sql should include("date_hour,")
    sql should include("channel,")
    sql should include("test_name,")
    sql should include("SUM(COALESCE(views, 0)) AS views")
    sql should include("SUM(COALESCE(total_spend, 0)) AS total_spend")
    sql should include("GROUP BY 1,2,3")
    sql should include("ORDER BY 1")
  }

  "fromRow" should "map query results to a separate Inline1 performance sample" in {
    val fields = FieldList.of(
      Field.of("date_hour", StandardSQLTypeName.TIMESTAMP),
      Field.of("channel", StandardSQLTypeName.STRING),
      Field.of("test_name", StandardSQLTypeName.STRING),
      Field.of("views", StandardSQLTypeName.INT64),
      Field.of("total_spend", StandardSQLTypeName.FLOAT64)
    )
    val values = List("1796083200.000000", "ACQUISITIONS_INLINE", "inline1-test", "12000", "24.50")
      .map(value => FieldValue.of(FieldValue.Attribute.PRIMITIVE, value))
      .asJava
    val row = FieldValueList.of(values, fields)

    Inline1PerformanceData.fromRow(row) shouldBe BigQueryInline1PerformanceResult(
      dateHour = "1796083200.000000",
      channel = "ACQUISITIONS_INLINE",
      testName = "inline1-test",
      views = "12000",
      totalSpend = "24.50"
    )
  }
}
