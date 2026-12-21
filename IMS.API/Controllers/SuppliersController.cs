using IMS.Domain.Features.Suppliers;
using IMS.Domain.Features.Suppliers.Models;
using Microsoft.AspNetCore.Mvc;

namespace IMS.API.Controllers;

[Route("api/[controller]")]
public class SuppliersController : ApiControllerBase
{
    private readonly SuppliersServices _service;

    public SuppliersController(SuppliersServices service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<ActionResult<List<SupplierResponseModel>>> GetList([FromQuery] string? search)
    {
        var result = await _service.GetListAsync(search);
        return Ok(result.Data);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<SupplierResponseModel>> GetById(int id)
    {
        var result = await _service.GetByIdAsync(id);
        return result.IsSuccess ? Ok(result.Data) : ToError(result);
    }

    [HttpPost]
    public async Task<ActionResult<SupplierResponseModel>> Create(SupplierCreateRequestModel request)
    {
        var result = await _service.CreateAsync(request);
        return result.IsSuccess
            ? CreatedAtAction(nameof(GetById), new { id = result.Data!.SupplierId }, result.Data)
            : ToError(result);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, SupplierUpdateRequestModel request)
    {
        var result = await _service.UpdateAsync(id, request);
        return result.IsSuccess ? NoContent() : ToError(result);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var result = await _service.DeleteAsync(id);
        return result.IsSuccess ? NoContent() : ToError(result);
    }
}
