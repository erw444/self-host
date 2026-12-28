(function(){
  'use strict';
  angular.module('app')
  .controller('NewEntryController', ['$scope','Blogs', '$ngConfirm', '$stateParams', '$state', function($scope, Blogs, $ngConfirm, $stateParams, $state){
    $scope.model = {};
    $scope.submit = submit;
    $scope.editor =  new Quill('#editor-container', {
      modules: {
        toolbar: [
          ['bold', 'italic'],
          ['link', 'blockquote', 'code-block', 'image'],
          [{ list: 'ordered' }, { list: 'bullet' }]
        ]
      },
      placeholder: 'Compose an epic...',
      theme: 'snow'
    });
    $scope.editor.on('text-change', function(){
      $scope.model.blogBody = $scope.editor.getText();
    })

    // When routed to root.editEntry the id state param tells us which blog to
    // edit; otherwise this is the plain "new blog" form.
    var editId = $stateParams.id ? parseInt($stateParams.id, 10) : null;
    $scope.editMode = !!editId;
    if (editId) {
      loadForEdit(editId);
    }

    function loadForEdit(id){
      Blogs.query().$promise.then(
        function(entries){
          var entry = (entries || []).filter(function(candidate){
            return candidate.id === id;
          })[0];
          if (!entry) {
            $ngConfirm('Blog was not found.');
            $state.go('root.welcome');
            return;
          }
          $scope.model.blogTitle = entry.title;
          $scope.model.blogTags = entry.tags || [];
          $scope.model.blogSeries = entry.series;
          $scope.editor.setText(entry.body || '');
        }, function(error){
          $ngConfirm('Blog could not be loaded.');
        });
    }

    
    function submit(){
      var promise = $scope.editMode
        ? Blogs.update({id: editId}, $scope.model).$promise
        : Blogs.save($scope.model).$promise;
      promise.then(
        function(data){
          if ($scope.editMode) {
            $state.go('root.welcome');
            $ngConfirm("Blog has been updated.");
          } else {
            $scope.model= {};
            $scope.editor.setContents([{ insert: '\n' }]);
            $ngConfirm("Blog has been posted.");
          }
        }, function(error){
          $ngConfirm($scope.editMode ? 'Blog was not updated.' : 'Blog was not posted.');
        });
      }
    }])
  })();