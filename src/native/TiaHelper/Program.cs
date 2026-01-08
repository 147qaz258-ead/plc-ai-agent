using System.CommandLine;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using TiaHelper.Services;
using TiaHelper.Commands;

namespace TiaHelper;

/// <summary>
/// Main entry point for the TIA Portal Helper CLI application
/// </summary>
public class Program
{
    /// <summary>
    /// Application entry point
    /// </summary>
    /// <param name="args">Command line arguments</param>
    /// <returns>Exit code</returns>
    public static async Task<int> Main(string[] args)
    {
        try
        {
            // Build configuration
            var configuration = new ConfigurationBuilder()
                .SetBasePath(Directory.GetCurrentDirectory())
                .AddJsonFile("appsettings.json", optional: false, reloadOnChange: true)
                .AddJsonFile($"appsettings.{Environment.GetEnvironmentVariable("DOTNET_ENVIRONMENT") ?? "Production"}.json", optional: true, reloadOnChange: true)
                .AddEnvironmentVariables()
                .Build();

            // Configure services
            var services = new ServiceCollection();
            services.ConfigureServices(configuration);

            var serviceProvider = services.BuildServiceProvider();
            var logger = serviceProvider.GetRequiredService<ILogger<Program>>();

            logger.LogInformation("TIA Portal Helper CLI starting...");

            // Create root command
            var rootCommand = new RootCommand("TIA Portal Helper CLI - Automation utility for PLC AI Agent");

            // Add subcommands
            rootCommand.AddCommand(new ScanCommand(serviceProvider));
            rootCommand.AddCommand(new ConnectCommand(serviceProvider));
            rootCommand.AddCommand(new DeployCommand(serviceProvider));
            rootCommand.AddCommand(new MonitorCommand(serviceProvider));
            rootCommand.AddCommand(new ExportCommand(serviceProvider));

            // Parse and execute command
            return await rootCommand.InvokeAsync(args);
        }
        catch (Exception ex)
        {
            Console.Error.WriteLine($"Fatal error: {ex.Message}");
            Console.Error.WriteLine($"Stack trace: {ex.StackTrace}");
            return 1;
        }
    }
}