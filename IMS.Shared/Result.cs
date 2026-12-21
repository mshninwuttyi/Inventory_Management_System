namespace IMS.Shared;

public enum ResultType
{
    Success,
    ValidationError,
    NotFound,
    /// <summary>The action is not allowed in the current state (e.g. editing a submitted PO).</summary>
    Conflict,
}

/// <summary>Standard return type for domain services.</summary>
public class Result<T>
{
    public bool IsSuccess => Type == ResultType.Success;
    public ResultType Type { get; private init; }
    public string Message { get; private init; } = string.Empty;
    public T? Data { get; private init; }

    public static Result<T> Success(T data, string message = "Success.") =>
        new() { Type = ResultType.Success, Data = data, Message = message };

    public static Result<T> ValidationError(string message) =>
        new() { Type = ResultType.ValidationError, Message = message };

    public static Result<T> NotFound(string message = "Data not found.") =>
        new() { Type = ResultType.NotFound, Message = message };

    public static Result<T> Conflict(string message) =>
        new() { Type = ResultType.Conflict, Message = message };
}
