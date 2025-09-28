var app = angular.module('dietApp', ['ngRoute']);

app.config(['$routeProvider', '$locationProvider', function($routeProvider, $locationProvider) {
  $routeProvider
    .when('/', { templateUrl: '/views/home.html', controller: 'HomeCtrl' })
    .when('/login', { templateUrl: '/views/login.html', controller: 'LoginCtrl' })
    .when('/register', { templateUrl: '/views/register.html', controller: 'RegisterCtrl' })
    .when('/profile', { templateUrl: '/views/profile.html', controller: 'ProfileCtrl' })
    .when('/queries', { templateUrl: '/views/queries.html', controller: 'QueriesCtrl' })
    .when('/tips', { templateUrl: '/views/tips.html', controller: 'TipsCtrl' })
    .otherwise({ redirectTo: '/' });
  // Ensure routes use "#/" instead of default "#!/" (AngularJS 1.6+)
  $locationProvider.hashPrefix('');
  // Explicitly avoid HTML5 mode to keep hash-based routing
  // $locationProvider.html5Mode(false);
}]);

app.run(['$rootScope', 'AuthService', function($rootScope, AuthService) {
  $rootScope.auth = AuthService;
}]);

