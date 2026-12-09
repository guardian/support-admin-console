package services

import com.typesafe.scalalogging.StrictLogging
import models.Channel
import models.DynamoErrors.{DynamoError, DynamoGetError}
import software.amazon.awssdk.services.dynamodb.DynamoDbClient
import software.amazon.awssdk.services.dynamodb.model.{AttributeValue, QueryRequest}
import utils.Circe.dynamoMapToJson
import zio.ZIO
import io.circe.derivation.{Configuration, ConfiguredCodec}

import scala.jdk.CollectionConverters.*

case class SlotSpend(
    testName: String,
    channel: String,
    spend: Double
) derives ConfiguredCodec

object SlotSpend {
  given Configuration = Configuration.default
}

class DynamoSlotSpend(client: DynamoDbClient, stage: String) extends DynamoService(stage, client) with StrictLogging {

  protected val tableName = s"slot-spend-$stage"

  def getSpend(channel: Channel, testName: String): ZIO[Any, DynamoError, SlotSpend] = {
    logger.info(s"requesting ${channel.toString}, $testName")
    get(
      QueryRequest.builder
        .tableName(tableName)
        .keyConditionExpression("channel = :channel AND testName = :testName")
        .expressionAttributeValues(
          Map(
            ":channel" -> AttributeValue.builder.s(channel.toString).build,
            ":testName" -> AttributeValue.builder.s(testName).build
          ).asJava
        )
        .build()
    )
      .map(item => dynamoMapToJson(item).as[SlotSpend])
      .flatMap {
        case Right(slotSpend) => ZIO.succeed(slotSpend)
        case Left(error)      => ZIO.fail(DynamoGetError(error))
      }
  }
}
