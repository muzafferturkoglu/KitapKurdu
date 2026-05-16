# Kitap Kurdu - Bulut Bilişim Final Projesi 🚀

Bu proje, Bulut Bilişim dersi final ödevi kapsamında geliştirilmiş tam kapsamlı bir Cloud-Native Web Uygulamasıdır. Modern web geliştirme ve DevOps (Docker, Kubernetes, CI/CD) pratikleri kullanılarak tasarlanmıştır.

## 📌 Proje Hakkında
**Kitap Kurdu**, kullanıcıların okudukları veya okuyacakları kitapları takip edebilecekleri, yorum ve puanlama yapabilecekleri bir sistemdir. 
Uygulama Frontend (Nginx), Backend (Node.js/Express) ve Veritabanı (PostgreSQL) bileşenlerinden oluşur ve tamamen konteyner mimarisinde (Docker) çalışır.

## 🎯 Final Projesi Gereksinimleri ve Karşılanan Özellikler

Proje yönergesinde istenilen tüm şartlar eksiksiz bir şekilde projeye dahil edilmiştir:

### 1. Docker ile Container Haline Getirme
- **Frontend:** Nginx kullanılarak `frontend/Dockerfile` ile dockerize edilmiştir.
- **Backend:** Node.js tabanlı API, `backend/Dockerfile` ile dockerize edilmiştir.

### 2. Kubernetes Üzerinde Çalıştırma (GKE)
Uygulama Google Kubernetes Engine (GKE) ortamına uygun olarak tasarlanmış manifest dosyalarına sahiptir. (`kubernetes/` dizini)

### 3. Zorunlu Kubernetes Objeleri ve Konfigürasyonları
- **Deployment:** `frontend`, `backend` ve `postgres` için `Deployment` objeleri kullanılmıştır (`frontend.yaml`, `backend.yaml`, `postgres.yaml`).
- **Service:** Pod'ların birbiriyle ve dışarıyla iletişimi için servisler tanımlanmıştır. Frontend için `LoadBalancer`, diğerleri için `ClusterIP` kullanılmıştır.
- **Scaling (HPA):** Frontend servisi için CPU kullanımına (%%50) dayalı `HorizontalPodAutoscaler` eklenmiştir (`hpa.yaml`).
- **Rolling Update:** Deployment dosyalarımızda `strategy: RollingUpdate` belirtilmiştir. Zero-downtime ile güncellemeler gerçekleşir. Yeni bir versiyon için: `kubectl set image deployment/frontend frontend=muzafferturkoglu/kitapkurdu-frontend:v2`
- **Rollback:** Geriye dönük bir hata anında eski sürüme dönmek için Kubernetes Rollback özelliği desteklenir. Komut: `kubectl rollout undo deployment/frontend`
- **Persistent Volume / PVC:** PostgreSQL veritabanının verilerinin kalıcı olması için 1GB kapasiteli PVC kullanılmıştır (`postgres.yaml`).
- **NetworkPolicy:** Güvenlik katmanı olarak sadece Backend'in veritabanına erişebilmesi için K8s Ağ Politikası yazılmıştır (`network-policy.yaml`).

### 4. CI/CD Pipeline
- **GitHub Actions** kullanılarak bir CI/CD otomasyonu kurulmuştur (`.github/workflows/ci-cd.yaml`).
- **Süreç:** Koda her push atıldığında Docker imajları otomatik oluşturulur (`build`), Docker Hub'a gönderilir (`push`) ve GKE (Google Kubernetes Engine) ortamına otomatik deploy edilir.

---

## 🛠 Kullanım ve Kurulum Talimatları

### Lokal Geliştirme Ortamında (Docker) Test Etmek İçin:
```bash
# Eğer docker-compose.yml var ise
docker-compose up --build
```
*(Yoksa manuel olarak image'ları build edip çalıştırabilirsiniz)*

### Kubernetes (GKE veya Minikube) Üzerinde Çalıştırmak İçin:

1. **Namespace Ayarlamaları (Opsiyonel)**
```bash
kubectl create namespace kitapkurdu
kubectl config set-context --current --namespace=kitapkurdu
```

2. **K8s Objelerini Ayağa Kaldırma:**
```bash
kubectl apply -f kubernetes/postgres.yaml
kubectl apply -f kubernetes/backend.yaml
kubectl apply -f kubernetes/frontend.yaml
kubectl apply -f kubernetes/hpa.yaml
kubectl apply -f kubernetes/network-policy.yaml
```

3. **Uygulamaya Erişim (LoadBalancer / Minikube IP):**
```bash
# Servislerin durumunu görmek için:
kubectl get svc
# Minikube kullanıyorsanız frontend tüneli açmak için:
minikube service frontend
```

---

## 🏗 Mimari Şeması (Konsept)
```text
[Kullanıcı] -> (Port: 80 LoadBalancer) -> [Frontend (Nginx Pod'ları / HPA)]
[Frontend] -> (Reverse Proxy /api) -> [Backend Service]
[Backend] -> (K8s Network Policy) -> [PostgreSQL Service & Pod]
[PostgreSQL] -> [Persistent Volume Claim]
```

## 👥 Sunum Hazırlığı
Bu proje klasörüyle birlikte `GitHub` üzerinde bir depo (repository) oluşturup dosyalarınızı buraya push edebilirsiniz. CI/CD pipeline'ı GitHub Secrets (`DOCKER_USERNAME`, `DOCKER_PASSWORD`, `GCP_CREDENTIALS`, vb.) ile konfigüre ettikten sonra tam otomatik hale gelecektir.
Sunum sırasında özellikle `HPA` nın podları scale etmesi, K8s üzerinden `rolling update` ve `rollback` işlemlerinin nasıl yapıldığı gösterilerek gereksinimler kanıtlanabilir.
