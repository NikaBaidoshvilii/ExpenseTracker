static class BudgetValidation
{
    public static Dictionary<string, string[]> Validate(BudgetRequest request)
    {
        var errors = new Dictionary<string, string[]>();

        if (string.IsNullOrWhiteSpace(request.Category))
        {
            errors["Category"] = ["Category is required."];
        }
        else if (request.Category.Length > 50)
        {
            errors["Category"] = ["Category must be 50 characters or less."];
        }

        if (request.Amount <= 0)
        {
            errors["Amount"] = ["Amount must be greater than 0."];
        }

        return errors;
    }
}