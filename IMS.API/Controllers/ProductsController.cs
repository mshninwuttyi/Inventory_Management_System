using IMS.Domain.Features.Products;
using IMS.Domain.Features.Products.Models;
using Microsoft.AspNetCore.Mvc;

namespace IMS.API.Controllers;

[Route("api/[controller]")]
public class ProductsController : ApiControllerBase
{
    private readonly ProductsServices _service;

    public ProductsController(ProductsServices service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<ActionResult<List<ProductResponseModel>>> GetList([FromQuery] string? search)
    {
        var result = await _service.GetListAsync(search);
        return Ok(result.Data);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ProductResponseModel>> GetById(int id)
    {
        var result = await _service.GetByIdAsync(id);
        return result.IsSuccess ? Ok(result.Data) : ToError(result);
    }

    [HttpPost]
    public async Task<ActionResult<ProductResponseModel>> Create(ProductCreateRequestModel request)
    {
        var result = await _service.CreateAsync(request);
        return result.IsSuccess
            ? CreatedAtAction(nameof(GetById), new { id = result.Data!.ProductId }, result.Data)
            : ToError(result);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, ProductUpdateRequestModel request)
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
