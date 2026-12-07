require 'json'

package = JSON.parse(File.read(File.join(__dir__, 'package.json')))

Pod::Spec.new do |s|
  s.name = 'RepBreakVideoShare'
  s.version = package['version']
  s.summary = 'Native branded video export and sharing for RepBreak'
  s.homepage = 'https://repbreak.local'
  s.license = { :type => 'MIT' }
  s.author = 'RepBreak'
  s.platforms = { :ios => '12.4' }
  s.source = { :path => '.' }
  s.source_files = 'ios/**/*.{h,m}'
  s.frameworks = 'AVFoundation', 'AVKit', 'Photos', 'UIKit'
  s.dependency 'React-Core'
end
