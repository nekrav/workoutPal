'use strict';
// Close the mobile menu after navigating without changing Bootstrap's focus handling.
document.querySelectorAll('#mainNav a').forEach(function (link) {
  link.addEventListener('click', function () {
    var navigation = document.getElementById('mainNav');
    if (window.bootstrap && navigation.classList.contains('show')) {
      bootstrap.Collapse.getOrCreateInstance(navigation, {toggle: false}).hide();
    }
  });
});
