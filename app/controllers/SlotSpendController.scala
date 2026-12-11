package controllers

import com.gu.googleauth.AuthAction
import com.typesafe.scalalogging.LazyLogging
import io.circe.syntax.EncoderOps
import models.Channel
import models.DynamoErrors.DynamoNotFoundError
import play.api.mvc.{AbstractController, Action, ActionBuilder, AnyContent, ControllerComponents, Result}
import services.DynamoSlotSpend
import utils.Circe.noNulls
import zio.{Unsafe, ZIO}

import scala.concurrent.{ExecutionContext, Future}

class SlotSpendController(
    authAction: ActionBuilder[AuthAction.UserIdentityRequest, AnyContent],
    components: ControllerComponents,
    stage: String,
    runtime: zio.Runtime[Any],
    dynamo: DynamoSlotSpend
)(implicit ec: ExecutionContext)
    extends AbstractController(components)
    with LazyLogging {

  private def run(f: => ZIO[Any, Throwable, Result]): Future[Result] =
    Unsafe.unsafe { implicit unsafe =>
      runtime.unsafe.runToFuture {
        f.catchAll(error => {
          logger.error(s"Returning InternalServerError to client: ${error.getMessage}", error)
          ZIO.succeed(InternalServerError(error.getMessage))
        })
      }
    }

  def getSlotSpend(channel: String, testName: String): Action[AnyContent] = authAction.async { request =>
    run {
      channel.toLowerCase match {
        case "inline1" =>
          dynamo
            .getSpend(Channel.Inline1, testName)
            .map(data => Ok(noNulls(data.asJson)))
            .catchSome { case DynamoNotFoundError(_) =>
              ZIO.succeed(NotFound(s"No spend data found for $channel test $testName"))
            }
        case _ =>
          logger.warn(s"Channel $channel does not have SlotSpend data")
          ZIO.succeed(BadRequest("unsupported channel"))
      }
    }
  }
}
