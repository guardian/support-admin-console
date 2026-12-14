package models

import io.circe.generic.semiauto.{deriveDecoder, deriveEncoder}
import io.circe.{Decoder, Encoder}

case class BigQueryInline1AnalyticsResult(
    dateHour: String,
    channel: String,
    testName: String,
    views: String,
    totalSpend: String
)
object BigQueryInline1AnalyticsResult {
  implicit val decoder: Decoder[BigQueryInline1AnalyticsResult] = deriveDecoder
  implicit val encoder: Encoder[BigQueryInline1AnalyticsResult] = deriveEncoder
}

