(function(){
  'use strict';
  
  let WelcomeController = function($scope, Blogs, $ngConfirm){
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

    ctrl.deleteEntry = function(id){
      $ngConfirm({
        title: 'Delete blog',
        content: 'Are you sure you want to delete this blog? This cannot be undone.',
        buttons: {
          ok: {
            text: 'Delete',
            btnClass: 'btn-danger',
            action: function(){
              Blogs.remove({id: id}).$promise.then(function(){
                ctrl.allBlogEntries = ctrl.allBlogEntries.filter(function(entry){
                  return entry.id !== id;
                });
                ctrl.availableTags = collectTags(ctrl.allBlogEntries);
                ctrl.availableSeries = collectSeries(ctrl.allBlogEntries);
                // Drop stale filters if the deleted blog was the last holder
                // of the active tag/series.
                if (ctrl.activeTag && ctrl.availableTags.indexOf(ctrl.activeTag) === -1) {
                  ctrl.activeTag = null;
                }
                if (ctrl.activeSeries && ctrl.availableSeries.indexOf(ctrl.activeSeries) === -1) {
                  ctrl.activeSeries = null;
                }
                applyFilter();
              }, function(){
                $ngConfirm('Blog could not be deleted.');
              });
            }
          },
          cancel: {
            text: 'Cancel',
            btnClass: 'btn-secondary',
            action: function(){}
          }
        }
      });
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
  
  WelcomeController.$inject = ['$scope', 'Blogs', '$ngConfirm'];
  angular.module('app').controller('WelcomeController', ['$scope', 'Blogs', '$ngConfirm', WelcomeController]);
})();
