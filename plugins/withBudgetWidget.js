const fs = require('fs');
const path = require('path');
const {
  withDangerousMod,
  withEntitlementsPlist,
  withXcodeProject,
} = require('@expo/config-plugins');

const defaultWidgetName = 'BudgetWidget';
const defaultBundleIdentifier = 'com.example.couplebudget';
const defaultAppGroupIdentifier = 'group.com.example.couplebudget';
const widgetFiles = ['BudgetWidget.swift', 'BudgetWidget-Info.plist', 'BudgetWidget.entitlements'];

function withBudgetWidget(config, props = {}) {
  const widgetName = props.widgetName || defaultWidgetName;
  const appBundleIdentifier = config.ios?.bundleIdentifier || defaultBundleIdentifier;
  const widgetBundleIdentifier = `${appBundleIdentifier}.${widgetName}`;
  const appGroupIdentifier = props.appGroupIdentifier || `group.${appBundleIdentifier}`;

  config = withEntitlementsPlist(config, (config) => {
    const appGroups = config.modResults['com.apple.security.application-groups'] || [];
    config.modResults['com.apple.security.application-groups'] = Array.from(
      new Set([...appGroups, appGroupIdentifier]),
    );

    return config;
  });

  config = withDangerousMod(config, [
    'ios',
    async (config) => {
      copyWidgetFiles({
        appGroupIdentifier,
        iosProjectRoot: config.modRequest.platformProjectRoot,
        widgetName,
      });

      return config;
    },
  ]);

  config = withXcodeProject(config, (config) => {
    addWidgetTarget({
      appGroupIdentifier,
      project: config.modResults,
      widgetBundleIdentifier,
      widgetName,
    });

    return config;
  });

  return config;
}

function copyWidgetFiles({ appGroupIdentifier, iosProjectRoot, widgetName }) {
  const sourceDir = path.join(__dirname, '..', 'ios-widget');
  const targetDir = path.join(iosProjectRoot, widgetName);

  fs.mkdirSync(targetDir, { recursive: true });

  for (const fileName of widgetFiles) {
    const source = path.join(sourceDir, fileName);
    const target = path.join(targetDir, fileName);
    const contents = fs
      .readFileSync(source, 'utf8')
      .replace(/group\.com\.example\.couplebudget/g, appGroupIdentifier);

    fs.writeFileSync(target, contents);
  }
}

function addWidgetTarget({
  appGroupIdentifier,
  project,
  widgetBundleIdentifier,
  widgetName,
}) {
  const existingTarget = getTargetByName(project, widgetName);
  const target =
    existingTarget || project.addTarget(widgetName, 'app_extension', widgetName, widgetBundleIdentifier);
  const targetUuid = target.uuid;

  if (!existingTarget) {
    project.addBuildPhase(
      [`${widgetName}/BudgetWidget.swift`],
      'PBXSourcesBuildPhase',
      'Sources',
      targetUuid,
    );
    project.addBuildPhase([], 'PBXFrameworksBuildPhase', 'Frameworks', targetUuid);
    project.addBuildPhase([], 'PBXResourcesBuildPhase', 'Resources', targetUuid);
  }

  updateWidgetBuildSettings({
    appGroupIdentifier,
    project,
    targetUuid,
    widgetBundleIdentifier,
    widgetName,
  });
}

function getTargetByName(project, targetName) {
  const nativeTargets = project.pbxNativeTargetSection();

  for (const [uuid, target] of Object.entries(nativeTargets)) {
    if (uuid.endsWith('_comment')) {
      continue;
    }

    const normalizedName = String(target.name || '').replace(/^"|"$/g, '');

    if (normalizedName === targetName) {
      return { uuid, pbxNativeTarget: target };
    }
  }

  return null;
}

function updateWidgetBuildSettings({
  project,
  targetUuid,
  widgetBundleIdentifier,
  widgetName,
}) {
  const nativeTarget = project.pbxNativeTargetSection()[targetUuid];
  const configurationList = project.pbxXCConfigurationList()[nativeTarget.buildConfigurationList];
  const buildConfigurations = project.pbxXCBuildConfigurationSection();

  for (const configuration of configurationList.buildConfigurations) {
    const buildSettings = buildConfigurations[configuration.value].buildSettings;

    buildSettings.APPLICATION_EXTENSION_API_ONLY = 'YES';
    buildSettings.CODE_SIGN_ENTITLEMENTS = `${widgetName}/${widgetName}.entitlements`;
    buildSettings.CURRENT_PROJECT_VERSION = '1';
    buildSettings.DEVELOPMENT_LANGUAGE = 'en';
    buildSettings.GENERATE_INFOPLIST_FILE = 'NO';
    buildSettings.INFOPLIST_FILE = `${widgetName}/${widgetName}-Info.plist`;
    buildSettings.IPHONEOS_DEPLOYMENT_TARGET = '16.0';
    buildSettings.MARKETING_VERSION = '1.0';
    buildSettings.PRODUCT_BUNDLE_IDENTIFIER = widgetBundleIdentifier;
    buildSettings.PRODUCT_NAME = `"${widgetName}"`;
    buildSettings.SKIP_INSTALL = 'YES';
    buildSettings.SWIFT_VERSION = '5.0';
    buildSettings.TARGETED_DEVICE_FAMILY = '"1,2"';
  }
}

module.exports = withBudgetWidget;
