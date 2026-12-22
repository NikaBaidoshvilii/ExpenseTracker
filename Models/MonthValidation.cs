static class MonthValidation
{
    public static Dictionary<string, string[]> Validate(int? month)
    {
        var errors = new Dictionary<string, string[]>();

        if (month < 1 || month > 12)
        {
            errors["month"] = ["Month must be between 1 and 12."];
        }

        return errors;
    }
}