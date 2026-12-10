package services

import com.google.cloud.bigquery.{Field, FieldList, FieldValue, FieldValueList, StandardSQLTypeName}
import models.BigQueryInline1PerformanceResult
import org.scalatest.flatspec.AnyFlatSpec
import org.scalatest.matchers.should.Matchers

import scala.jdk.CollectionConverters._

class Inline1PerformanceDataSpec extends AnyFlatSpec with Matchers {
  "Inline1 performance query" should "use the slot spend table and named parameters" in {
    val sql = Inline1PerformanceData.query
    sql should include("`datatech-platform-prod.intermediate.slot_spend_hourly`")
    sql should include("test_name = @testName")
    sql should include("channel = @channel")
    sql should not include "fact_holding_acquisition"
    Inline1PerformanceData.warehouseChannel shouldBe "ACQUISITIONS_INLINE"
  }

  it should "return hourly impressions and spend using the source column names" in {
    val sql = Inline1PerformanceData.query
    sql should include("TIMESTAMP_TRUNC(TIMESTAMP(date_hour), HOUR, 'UTC')")
    sql should include("SUM(COALESCE(views, 0)) AS impressions")
    sql should include("SUM(COALESCE(total_spend, 0)) AS spend")
    sql should include("GROUP BY 1")
    sql should include("ORDER BY 1")
  }

  "fromRow" should "map query results to a separate Inline1 performance sample" in {
    val fields = FieldList.of(
      Field.of("timestamp", StandardSQLTypeName.INT64),
      Field.of("impressions", StandardSQLTypeName.INT64),
      Field.of("spend", StandardSQLTypeName.FLOAT64)
    )
    val values = List("1796083200000", "12000", "24.50")
      .map(value => FieldValue.of(FieldValue.Attribute.PRIMITIVE, value))
      .asJava
    val row = FieldValueList.of(values, fields)

    Inline1PerformanceData.fromRow(row) shouldBe BigQueryInline1PerformanceResult(1796083200000L, 12000L, 24.5)
  }
}
