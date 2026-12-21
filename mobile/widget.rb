# Run once after sync on macOS with the xcodeproj gem installed.
require 'xcodeproj'
require 'fileutils'
Dir.chdir(__dir__)
path = 'ios/App/App.xcodeproj'
project = Xcodeproj::Project.open(path)
app = project.targets.find { |t| t.name == 'App' }
raise 'App target missing' unless app
folder = 'ios/App/QuickWidget'
FileUtils.mkdir_p(folder)
FileUtils.cp('QuickWidget.swift', folder)
Xcodeproj::Plist.write_to_path({
  'CFBundleDisplayName'=>'Toolest',
  'CFBundleIdentifier'=>'$(PRODUCT_BUNDLE_IDENTIFIER)',
  'CFBundleExecutable'=>'$(EXECUTABLE_NAME)',
  'CFBundlePackageType'=>'XPC!',
  'CFBundleVersion'=>'$(CURRENT_PROJECT_VERSION)',
  'CFBundleShortVersionString'=>'$(MARKETING_VERSION)',
  'NSExtension'=>{'NSExtensionPointIdentifier'=>'com.apple.widgetkit-extension'}
}, folder+'/Info.plist')
target=project.targets.find { |t| t.name=='QuickWidget' }
unless target
  target=project.new_target(:app_extension,'QuickWidget',:ios,'17.0')
  group=project.main_group.new_group('QuickWidget','QuickWidget')
  target.add_file_references([group.new_file('QuickWidget.swift')])
  app.add_dependency(target)
  phase=app.new_copy_files_build_phase('Embed QuickWidget')
  phase.dst_subfolder_spec='13'
  phase.add_file_reference(target.product_reference,true)
end
target.build_configurations.each do |config|
  base=app.build_configurations.find { |item| item.name==config.name }.build_settings
  config.build_settings.merge!({
    'SWIFT_VERSION'=>'5.0','INFOPLIST_FILE'=>'QuickWidget/Info.plist',
    'APPLICATION_EXTENSION_API_ONLY'=>'YES','SKIP_INSTALL'=>'YES',
    'PRODUCT_BUNDLE_IDENTIFIER'=>base.fetch('PRODUCT_BUNDLE_IDENTIFIER')+'.quick',
    'CURRENT_PROJECT_VERSION'=>base.fetch('CURRENT_PROJECT_VERSION','1'),
    'MARKETING_VERSION'=>base.fetch('MARKETING_VERSION','1.0')
  })
end
project.save
