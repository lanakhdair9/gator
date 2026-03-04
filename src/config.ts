import fs from "fs";
import os from "os";
import path from "path";

export type Config = {
  dbUrl: string;
  currentUserName?: string;
};

// helper: get full path to ~/.gatorconfig.json
function getConfigFilePath(): string {
  return path.join(os.homedir(), ".gatorconfig.json");
}

// helper: validate parsed JSON
function validateConfig(rawConfig: any): Config {
  if (!rawConfig.db_url || typeof rawConfig.db_url !== "string") {
    throw new Error("Invalid config: db_url is required");
  }

  return {
    dbUrl: rawConfig.db_url,
    currentUserName: rawConfig.current_user_name,
  };
}

// helper: write config to file
function writeConfig(cfg: Config): void {
  const filePath = getConfigFilePath();

  const data = {
    db_url: cfg.dbUrl,
    current_user_name: cfg.currentUserName,
  };

  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

// exported: read config
export function readConfig(): Config {
  const filePath = getConfigFilePath();

  const fileContent = fs.readFileSync(filePath, "utf-8");
  const parsed = JSON.parse(fileContent);

  return validateConfig(parsed);
}

// exported: set user
export function setUser(userName: string): void {
  const config = readConfig();
  config.currentUserName = userName;
  writeConfig(config);
}

