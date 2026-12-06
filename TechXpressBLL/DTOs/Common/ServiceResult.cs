namespace TechXpressBLL.DTOs.Common
{
    public enum ServiceError
    {
        None = 0,
        NotFound = 1,
        Validation = 2,
        Conflict = 3
    }

    public class ServiceResult
    {
        public bool Success { get; init; }
        public ServiceError Error { get; init; }
        public string? Message { get; init; }

        public static ServiceResult Ok() => new() { Success = true };
        public static ServiceResult Fail(ServiceError error, string message) =>
            new() { Success = false, Error = error, Message = message };
    }

    public class ServiceResult<T> : ServiceResult
    {
        public T? Data { get; init; }

        public static ServiceResult<T> Ok(T data) => new() { Success = true, Data = data };
        public new static ServiceResult<T> Fail(ServiceError error, string message) =>
            new() { Success = false, Error = error, Message = message };
    }
}
