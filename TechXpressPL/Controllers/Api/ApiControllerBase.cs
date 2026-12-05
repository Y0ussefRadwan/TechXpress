using Microsoft.AspNetCore.Mvc;
using TechXpressBLL.DTOs.Common;

namespace TechXpressPL.Controllers.Api
{
    [ApiController]
    public abstract class ApiControllerBase : ControllerBase
    {
        protected IActionResult ToError(ServiceResult result)
        {
            var body = new { message = result.Message };
            return result.Error switch
            {
                ServiceError.NotFound => NotFound(body),
                ServiceError.Conflict => Conflict(body),
                _ => BadRequest(body)
            };
        }
    }
}
