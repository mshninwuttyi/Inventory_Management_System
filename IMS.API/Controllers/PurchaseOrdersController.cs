using IMS.Domain.Features.PurchaseOrders;
using IMS.Domain.Features.PurchaseOrders.Models;
using Microsoft.AspNetCore.Mvc;

namespace IMS.API.Controllers;

[Route("api/[controller]")]
public class PurchaseOrdersController : ApiControllerBase
{
    private readonly PurchaseOrdersServices _service;

    public PurchaseOrdersController(PurchaseOrdersServices service)
    {
        _service = service;
    }

    /// <param name="search">PO number or supplier name.</param>
    /// <param name="status">Draft, Submitted, Received or Cancelled.</param>
    [HttpGet]
    public async Task<ActionResult<List<PurchaseOrderListItemModel>>> GetList(
        [FromQuery] string? search, [FromQuery] string? status)
    {
        var result = await _service.GetListAsync(search, status);
        return result.IsSuccess ? Ok(result.Data) : ToError(result);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<PurchaseOrderDetailModel>> GetById(int id)
    {
        var result = await _service.GetByIdAsync(id);
        return result.IsSuccess ? Ok(result.Data) : ToError(result);
    }

    [HttpPost]
    public async Task<ActionResult<PurchaseOrderDetailModel>> Create(PurchaseOrderSaveRequestModel request)
    {
        var result = await _service.CreateAsync(request);
        return result.IsSuccess
            ? CreatedAtAction(nameof(GetById), new { id = result.Data!.PurchaseOrderId }, result.Data)
            : ToError(result);
    }

    /// <summary>Draft only.</summary>
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, PurchaseOrderSaveRequestModel request)
    {
        var result = await _service.UpdateAsync(id, request);
        return result.IsSuccess ? NoContent() : ToError(result);
    }

    /// <summary>Draft only.</summary>
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var result = await _service.DeleteAsync(id);
        return result.IsSuccess ? NoContent() : ToError(result);
    }

    /// <summary>Draft → Submitted.</summary>
    [HttpPost("{id:int}/submit")]
    public async Task<ActionResult<PurchaseOrderDetailModel>> Submit(int id)
    {
        var result = await _service.SubmitAsync(id);
        return result.IsSuccess ? Ok(result.Data) : ToError(result);
    }

    /// <summary>Submitted → Received.</summary>
    [HttpPost("{id:int}/receive")]
    public async Task<ActionResult<PurchaseOrderDetailModel>> Receive(int id)
    {
        var result = await _service.ReceiveAsync(id);
        return result.IsSuccess ? Ok(result.Data) : ToError(result);
    }

    /// <summary>Draft or Submitted → Cancelled.</summary>
    [HttpPost("{id:int}/cancel")]
    public async Task<ActionResult<PurchaseOrderDetailModel>> Cancel(int id)
    {
        var result = await _service.CancelAsync(id);
        return result.IsSuccess ? Ok(result.Data) : ToError(result);
    }
}
