(function () {
	'use strict';

	function BlogSummaryController($sce) {
		var ctrl = this;
		
		ctrl.$onChanges = function(){
			if(ctrl.blogEntry){
				ctrl.localBlogEntry = angular.copy(ctrl.blogEntry);
				// The body is rich text (HTML) from the editor; render it
				// as HTML instead of escaping it via {{}} interpolation.
				ctrl.localBlogEntry.bodyHtml = $sce.trustAsHtml(ctrl.localBlogEntry.body || '');
			}
		}
	}
	BlogSummaryController.$inject = ['$sce'];

	angular.module('app').component('blogSummary', {
		templateUrl: 'js/components/blogSummary/blogSummary.html',
		controller: BlogSummaryController,
		bindings: {
			blogEntry: '<',
			onDelete: '&'
		}
	});
})();
