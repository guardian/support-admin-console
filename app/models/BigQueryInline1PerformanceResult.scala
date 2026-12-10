package models

import io.circe.generic.semiauto.{deriveDecoder, deriveEncoder}
import io.circe.{Decoder, Encoder}

case class BigQueryInline1PerformanceResult(
    timestamp: Long,
    impressions: Long,
    spend: Double
)
object BigQueryInline1PerformanceResult {
  implicit val decoder: Decoder[BigQueryInline1PerformanceResult] = deriveDecoder
  implicit val encoder: Encoder[BigQueryInline1PerformanceResult] = deriveEncoder
}
