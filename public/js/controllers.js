app.controller('HomeCtrl', ['$scope', function($scope) {
  $scope.title = 'Welcome to the Health Diet Recommendation System';
}]);

app.controller('LoginCtrl', ['$scope', 'AuthService', function($scope, AuthService) {
  $scope.form = {};
  $scope.error = null;
  $scope.submit = function() {
    $scope.error = null;
    AuthService.login($scope.form.email, $scope.form.password).then(function() {
      window.location.hash = '#/';
    }).catch(function(err) {
      $scope.error = (err.data && err.data.error) || 'Login failed';
    });
  };
}]);

app.controller('RegisterCtrl', ['$scope', 'AuthService', function($scope, AuthService) {
  $scope.form = {};
  $scope.success = false;
  $scope.error = null;
  $scope.submit = function() {
    $scope.error = null;
    AuthService.register($scope.form.full_name, $scope.form.email, $scope.form.password).then(function() {
      $scope.success = true;
    }).catch(function(err) {
      $scope.error = (err.data && err.data.error) || 'Registration failed';
    });
  };
}]);

app.controller('ProfileCtrl', ['$scope', 'Api', function($scope, Api) {
  $scope.profile = {};
  $scope.message = null;
  Api.get('/profile').then(function(res){
    $scope.profile = res.data.profile;
  });
  $scope.save = function(){
    Api.put('/profile', $scope.profile).then(function(){
      $scope.message = 'Saved';
    });
  };
}]);

app.controller('QueriesCtrl', ['$scope', 'Api', function($scope, Api) {
  $scope.queries = [];
  $scope.newQuery = {};
  function load() {
    Api.get('/queries').then(function(res) {
      $scope.queries = res.data.queries;
      // For demo: fetch details per query to include recommendations
      $scope.queries.forEach(function(q, idx){
        Api.get('/queries/' + q.id).then(function(r){
          $scope.queries[idx].recommendations = r.data.recommendations;
        });
      });
    });
  }
  load();
  $scope.create = function(){
    Api.post('/queries', $scope.newQuery).then(function(){
      $scope.newQuery = {};
      load();
    });
  };
}]);

app.controller('TipsCtrl', ['$scope', 'Api', 'AuthService', function($scope, Api, AuthService) {
  $scope.tips = [];
  $scope.newTip = {};
  function load() { Api.get('/tips').then(function(res){ $scope.tips = res.data.tips; }); }
  load();
  $scope.canPost = function(){ return AuthService.user && (AuthService.user.role === 'dietitian' || AuthService.user.role === 'admin'); };
  $scope.create = function(){
    Api.post('/tips', $scope.newTip).then(function(){ $scope.newTip = {}; load(); });
  };
}]);

