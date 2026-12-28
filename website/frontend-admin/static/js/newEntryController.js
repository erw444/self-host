(function(){
  'use strict';
  angular.module('app')
  .controller('NewEntryController', ['$scope','Blogs', '$ngConfirm', '$stateParams', '$state', function($scope, Blogs, $ngConfirm, $stateParams, $state){
    $scope.model = {};
    $scope.submit = submit;
    $scope.addTag = addTag;
    $scope.removeTag = removeTag;
    $scope.toggleTag = toggleTag;
    $scope.isTagSelected = isTagSelected;
    $scope.seriesOptions = [];
    $scope.allTags = [];
    $scope.tagDropdownOpen = false;
    $scope.newTag = '';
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
      // Store the body as rich-text HTML so formatting and embedded
      // images survive the round trip (getText() strips them).
      // Quill 1.3.6 has no getSemanticHTML(); root.innerHTML is the
      // editor's HTML for this version.
      var html = $scope.editor.getSemanticHTML
        ? $scope.editor.getSemanticHTML()
        : $scope.editor.root.innerHTML;
      $scope.model.blogBody = isEmptyHtml(html) ? '' : html;
    })

    // When routed to root.editEntry the id state param tells us which blog to
    // edit; otherwise this is the plain "new blog" form.
    var editId = $stateParams.id ? parseInt($stateParams.id, 10) : null;
    $scope.editMode = !!editId;

    // One fetch feeds both the dropdown options (existing series/tags) and
    // the edit prefill.
    Blogs.query().$promise.then(
      function(entries){
        entries = entries || [];
        buildOptions(entries);
        if (editId) {
          var entry = entries.filter(function(candidate){
            return candidate.id === editId;
          })[0];
          if (!entry) {
            $ngConfirm('Blog was not found.');
            $state.go('root.welcome');
            return;
          }
          prefill(entry);
        }
      }, function(error){
        $ngConfirm('Existing blogs could not be loaded.');
      });

    function buildOptions(entries){
      var series = {};
      var tags = {};
      entries.forEach(function(entry){
        if (entry.series) {
          series[entry.series] = true;
        }
        (entry.tags || []).forEach(function(tag){
          tags[tag] = true;
        });
      });
      $scope.seriesOptions = Object.keys(series).sort();
      $scope.allTags = Object.keys(tags).sort();
    }

    function prefill(entry){
      $scope.model.blogTitle = entry.title;
      $scope.model.blogTags = (entry.tags || []).slice();
      $scope.model.blogSeries = entry.series;
      setBody(entry.body || '');
    }

    function setBody(body){
      // New bodies are stored as HTML; older ones are plain text.
      if (/^\s*</.test(body)) {
        // Quill 1.3.6's Clipboard.convert takes an HTML string; the
        // { html: ... } object form is Quill 2.x.
        $scope.editor.setContents($scope.editor.clipboard.convert(body));
      } else {
        $scope.editor.setText(body);
      }
    }

    function isEmptyHtml(html){
      // Quill renders an empty editor as "<p><br></p>"; treat that (and
      // whitespace-only markup) as empty so the backend's required-body
      // check still rejects blank posts.
      if (!html) {
        return true;
      }
      var text = html.replace(/<[^>]*>/g, '').replace(/&nbsp;/gi, ' ').trim();
      return text === '' && !/<img/i.test(html);
    }

    function isTagSelected(tag){
      return ($scope.model.blogTags || []).indexOf(tag) !== -1;
    }

    function toggleTag(tag){
      if (isTagSelected(tag)) {
        removeTag(tag);
      } else {
        addTagValue(tag);
      }
    }

    function addTag(){
      var tag = ($scope.newTag || '').trim();
      $scope.newTag = '';
      if (tag) {
        addTagValue(tag);
      }
    }

    function addTagValue(tag){
      if (!isTagSelected(tag)) {
        $scope.model.blogTags = ($scope.model.blogTags || []).concat([tag]);
      }
    }

    function removeTag(tag){
      $scope.model.blogTags = ($scope.model.blogTags || []).filter(function(candidate){
        return candidate !== tag;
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
            $scope.tagDropdownOpen = false;
            $scope.editor.setContents([{ insert: '\n' }]);
            $ngConfirm("Blog has been posted.");
          }
        }, function(error){
          $ngConfirm($scope.editMode ? 'Blog was not updated.' : 'Blog was not posted.');
        });
      }
    }])
  })();