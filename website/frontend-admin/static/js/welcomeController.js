(function(){
  'use strict';
  
  let WelcomeController = function($scope, Blogs){
    var ctrl = this;
    ctrl.allBlogEntries = [];
    ctrl.blogEntries = [];
    ctrl.availableTags = [];
    ctrl.activeTag = null;
    ctrl.availableSeries = [];
    ctrl.activeSeries = null;
    getBlogs();

    ctrl.toggleTagFilter = function(tag){
      ctrl.activeTag = (ctrl.activeTag === tag) ? null : tag;
      applyFilter();
    };

    ctrl.toggleSeriesFilter = function(series){
      ctrl.activeSeries = (ctrl.activeSeries === series) ? null : series;
      applyFilter();
    };
    
    function getBlogs() {
    	Blogs.query($scope.model).$promise.then(
	        function(data){
	          ctrl.allBlogEntries = data || [];
	          ctrl.availableTags = collectTags(ctrl.allBlogEntries);
	          ctrl.availableSeries = collectSeries(ctrl.allBlogEntries);
	          applyFilter();
	        });
    }

    function collectTags(entries) {
      var tags = {};
      entries.forEach(function(entry){
        (entry.tags || []).forEach(function(tag){
          tags[tag.toLowerCase()] = tag;
        });
      });
      return Object.keys(tags).sort().map(function(key){ return tags[key]; });
    }

    function collectSeries(entries) {
      var series = {};
      entries.forEach(function(entry){
        if (entry.series) {
          series[entry.series.toLowerCase()] = entry.series;
        }
      });
      return Object.keys(series).sort().map(function(key){ return series[key]; });
    }

    function applyFilter() {
      var entries = ctrl.allBlogEntries;
      if (ctrl.activeTag) {
        var wantedTag = ctrl.activeTag.toLowerCase();
        entries = entries.filter(function(entry){
          return (entry.tags || []).some(function(tag){
            return tag.toLowerCase() === wantedTag;
          });
        });
      }
      if (ctrl.activeSeries) {
        var wantedSeries = ctrl.activeSeries.toLowerCase();
        entries = entries.filter(function(entry){
          return (entry.series || '').toLowerCase() === wantedSeries;
        });
      }
      ctrl.blogEntries = entries;
    }
  }
  
  WelcomeController.$inject = ['$scope', 'Blogs'];
  angular.module('app').controller('WelcomeController', ['$scope', 'Blogs', WelcomeController]);
})();
