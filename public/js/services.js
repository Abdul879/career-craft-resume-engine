app.factory('Api', ['$http', function($http) {
  var base = '/api';
  return {
    post: function(path, data) { return $http.post(base + path, data); },
    get: function(path, config) { return $http.get(base + path, config); },
    put: function(path, data) { return $http.put(base + path, data); }
  };
}]);

app.factory('AuthService', ['$window', 'Api', function($window, Api) {
  var svc = {
    token: $window.localStorage.getItem('token'),
    user: JSON.parse($window.localStorage.getItem('user') || 'null'),
    isAuthenticated: function() { return !!svc.token; },
    login: function(email, password) {
      return Api.post('/auth/login', { email: email, password: password }).then(function(res) {
        svc.token = res.data.token;
        svc.user = res.data.user;
        $window.localStorage.setItem('token', svc.token);
        $window.localStorage.setItem('user', JSON.stringify(svc.user));
        return res.data;
      });
    },
    register: function(fullName, email, password) {
      return Api.post('/auth/register', { full_name: fullName, email: email, password: password });
    },
    logout: function() {
      return Api.post('/auth/logout', {}).finally(function() {
        svc.token = null;
        svc.user = null;
        $window.localStorage.removeItem('token');
        $window.localStorage.removeItem('user');
        window.location.hash = '#/';
      });
    }
  };

  // Attach token to all requests
  var originalOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function() {
    originalOpen.apply(this, arguments);
    if (svc.token) {
      this.setRequestHeader('Authorization', 'Bearer ' + svc.token);
    }
  };

  return svc;
}]);

