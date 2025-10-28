# from django.contrib import admin
# from django.urls import path, include
# from django.conf import settings
# from django.conf.urls.static import static
# from rest_framework.routers import DefaultRouter
# from api.views import MigrationJobViewSet
# from api import views

# # API Router
# router = DefaultRouter()
# router.register(r'jobs', MigrationJobViewSet)

# # Main URLs
# urlpatterns = [
#     path('admin/', admin.site.urls),
#     path('api/', include(router.urls)),
#     path('api/tables/', views.list_tables, name='list_tables'),
#     path('api/tables/<str:table_name>/', views.table_data, name='table_data'),
#     path('api/tables/<str:table_name>/delete/', views.delete_table, name='delete_table'),
#     path('api/dashboard/', views.dashboard_stats, name='dashboard_stats'),
# ]

# if settings.DEBUG:
#     urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)