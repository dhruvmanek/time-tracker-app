Pod::Spec.new do |s|
  s.name           = 'ShareImage'
  s.version        = '1.0.0'
  s.summary        = 'Shares a picture as a real image.'
  s.description    = 'Used by Tikko to share the day and week cards so iOS offers Save Image and apps receive a photo.'
  s.license        = 'MIT'
  s.author         = 'Tikko'
  s.homepage       = 'https://gettikko.com'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = '**/*.{h,m,swift}'
end
