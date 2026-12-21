using IMS.Shared;
using Microsoft.AspNetCore.Mvc;

namespace IMS.API.Controllers;

/// <summary>Base for all API controllers: shared Result → HTTP error mapping.</summary>
[ApiController]
public abstract class ApiControllerBase : ControllerBase
{
    // Maps a failed Result to a ProblemDetails response (same shape as automatic validation errors).
    protected ObjectResult ToError<T>(Result<T> result) => result.Type switch
    {
        ResultType.NotFound => Problem(result.Message, statusCode: StatusCodes.Status404NotFound),
        ResultType.Conflict => Problem(result.Message, statusCode: StatusCodes.Status409Conflict),
        _ => Problem(result.Message, statusCode: StatusCodes.Status400BadRequest),
    };
}
