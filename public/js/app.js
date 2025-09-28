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
  // hashbang routing keeps it simple under Apache
}]);

app.run(['$rootScope', 'AuthService', function($rootScope, AuthService) {
  $rootScope.auth = AuthService;
}]);

