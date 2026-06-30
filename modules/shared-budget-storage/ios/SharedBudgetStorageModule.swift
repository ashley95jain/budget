import ExpoModulesCore
import Foundation

public class SharedBudgetStorageModule: Module {
  public func definition() -> ModuleDefinition {
    Name("SharedBudgetStorage")

    AsyncFunction("saveSnapshot") { (snapshotJson: String, appGroupIdentifier: String) -> Bool in
      guard let defaults = UserDefaults(suiteName: appGroupIdentifier) else {
        return false
      }

      defaults.set(snapshotJson, forKey: "budget.widget.snapshot")
      defaults.set(Date().timeIntervalSince1970, forKey: "budget.widget.updatedAt")
      return defaults.synchronize()
    }
  }
}
