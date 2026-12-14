package services

import com.google.cloud.bigquery.{BigQuery, FieldValueList, TableResult}
import models.BigQueryResult
import zio.ZIO

import scala.jdk.CollectionConverters._

class LTV3Service(bigQuery: BigQuery) extends BigQueryService(bigQuery) {
  private def toBigQueryResult(row: FieldValueList): BigQueryResult = {
    val bigQueryResult = LTV3Service.fromRow(row)
    logger.debug(bigQueryResult.toString)
    bigQueryResult
  }

  private def getBigQueryResult(result: TableResult): List[BigQueryResult] = {
    result.getValues.asScala.map(toBigQueryResult).toList
  }

  def getLTV3Data(testName: String, channel: String, stage: String): ZIO[Any, BigQueryError, List[BigQueryResult]] =
    ZIO.fromEither(LTV3Service.buildQuery(channel)).flatMap { query =>
      logger.info(s"Running LTV3 query for test '$testName' on channel '$channel' in '$stage'")
      runQuery(query, testName).map(result => getBigQueryResult(result))
    }
}

object LTV3Service {
  def buildQuery(channel: String): Either[BigQueryError, String] =
    channel match {
      case "Epic"    => Right(querySql("ACQUISITIONS_EPIC"))
      case "Banner1" => Right(querySql("ACQUISITIONS_ENGAGEMENT_BANNER"))
      case "Banner2" => Right(querySql("ACQUISITIONS_SUBSCRIPTIONS_BANNER"))
      case other     => Left(BigQueryError(s"Unsupported channel: $other"))
    }

  private def querySql(channelInQuery: String): String =
    s"""SELECT
      ab.name AS test_name,
      ab.variant AS variant_name,
      component_type,
      SUM(acquisition_ltv_3_year) AS ltv3,
    FROM `datatech-platform-prod.reader_revenue.fact_holding_acquisition`
    CROSS JOIN UNNEST(ab_tests) AS ab
    WHERE  ab.name = @testName
    AND component_type ='$channelInQuery'
    GROUP BY 1,2,3
    """

  def fromRow(row: FieldValueList): BigQueryResult =
    BigQueryResult(
      row.get("test_name").getStringValue,
      row.get("variant_name").getStringValue,
      row.get("component_type").getStringValue,
      row.get("ltv3").getDoubleValue
    )
}
