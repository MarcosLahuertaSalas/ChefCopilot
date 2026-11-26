FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY ["ChefCopilot.Domain/ChefCopilot.Domain.csproj", "ChefCopilot.Domain/"]
COPY ["ChefCopilot.Application/ChefCopilot.Application.csproj", "ChefCopilot.Application/"]
COPY ["ChefCopilot.Infrastructure/ChefCopilot.Infrastructure.csproj", "ChefCopilot.Infrastructure/"]
COPY ["ChefCopilot.WebApi/ChefCopilot.WebApi.csproj", "ChefCopilot.WebApi/"]
RUN dotnet restore "ChefCopilot.WebApi/ChefCopilot.WebApi.csproj"

COPY . .
RUN dotnet publish "ChefCopilot.WebApi/ChefCopilot.WebApi.csproj" -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
COPY --from=build /app/publish .
EXPOSE 8080
CMD ["sh", "-c", "ASPNETCORE_URLS=http://0.0.0.0:${PORT:-8080} dotnet ChefCopilot.WebApi.dll"]
