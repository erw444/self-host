(function(){
  'use strict';
  angular.module('app')
  .factory('Blogs', ['$resource', function($resource) {
    return $resource('/blog', {}, {
      query: {method: 'GET', url: '/blog', isArray: true},
      save: {method: 'PUT', url: '/blog'},
      update: {method: 'PUT', url: '/blog/:id'},
      remove: {method: 'DELETE', url: '/blog/:id'}
    });
  }]);
})();
