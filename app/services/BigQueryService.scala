package services

import com.google.api.gax.core.FixedCredentialsProvider
import com.google.auth.oauth2.GoogleCredentials
import com.google.cloud.RetryOption
import com.google.cloud.bigquery.{
  BigQuery,
  BigQueryOptions,
  JobInfo,
  QueryJobConfiguration,
  QueryParameterValue,
  TableResult
}
import com.typesafe.scalalogging.LazyLogging
import zio.ZIO

import java.io.ByteArrayInputStream
import zio.ZIO.attemptBlocking

case class BigQueryError(message: String) extends Throwable

class BigQueryService(bigQuery: BigQuery) extends LazyLogging {
  def runQuery(
      queryString: String,
      testName: String,
      parameters: Map[String, QueryParameterValue] = Map.empty
  ): ZIO[Any, BigQueryError, TableResult] =
    attemptBlocking {
      val queryBuilder = QueryJobConfiguration
        .newBuilder(queryString)
        .setUseLegacySql(false)
        .addNamedParameter("testName", QueryParameterValue.string(testName))

      parameters.foreach { case (name, value) => queryBuilder.addNamedParameter(name, value) }
      val queryConfig = queryBuilder.build()

      var queryJob = bigQuery.create(JobInfo.of(queryConfig))

      queryJob = queryJob.waitFor(RetryOption.maxAttempts(0))

      Option(queryJob)

    }.flatMap {
      case None      => ZIO.fail(BigQueryError("Cannot create query job"))
      case Some(job) =>
        Option(job.getStatus.getError) match {
          case None =>
            ZIO.succeed(
              job.getQueryResults()
            )
          case Some(error) => ZIO.fail(BigQueryError("Cannot retrieve results"))
        }
    }.mapError(error => {
      logger.error(s"Error running query: $error")
      BigQueryError(error.toString)
    })

}

object BigQueryService {
  def createClient(stage: String, jsonCredentials: String): BigQuery = {
    val wifCredentialsConfig = GoogleCredentials.fromStream(
      new ByteArrayInputStream(jsonCredentials.getBytes())
    )

    val credentials = FixedCredentialsProvider.create(wifCredentialsConfig).getCredentials
    val projectId = s"datatech-platform-${stage.toLowerCase}"
    BigQueryOptions
      .newBuilder()
      .setCredentials(credentials)
      .setProjectId(projectId)
      .build()
      .getService
  }
}
