# Bulut Bilişim Dersi Final Projesi - Kitap Kurdu asdasd

**Hazırlayan:** Muzaffer TÜRKOĞLU 23010310074  
**Ders:** Bulut Bilişim  

## Projenin Amacı ve Özeti
Bu proje, dönem boyunca işlediğimiz konteynerizasyon ve orkestrasyon (Docker & Kubernetes) konularının uygulamalı bir örneği olarak geliştirildi. Projede temel bir "Kitap Takip Sistemi" (Kitap Kurdu) kodladım. Fakat asıl odak noktam, bu uygulamanın kodlarından ziyade uygulamanın cloud-native prensiplere uygun olarak Kubernetes ortamına (GKE) deploy edilmesi ve bir CI/CD otomasyonunun kurulmasıydı.

Uygulama üzerinden kullanıcılar sisteme üye olup giriş yapabiliyor, okudukları veya okuyacakları kitapları sisteme ekleyip onlara puan ve yorum girebiliyorlar. Kullanıcı tarafı (frontend) dış kütüphane olmadan Vanilla JS ve HTML/CSS ile yazıldı. Arka plan (backend) tarafında ise Node.js & Express ve veritabanı olarak PostgreSQL yer alıyor. Giriş işlemleri JWT kullanılarak yapılıyor.

## Klasör Yapısı ve İçerikler
Projeyi kodların karışmaması için modüler bir şekilde şu klasörlere ayırdım:
- `frontend/`: Kullanıcı arayüzü kodlarım ve web sunucusu için yazdığım Dockerfile ile Nginx reverse proxy ayarı (nginx.conf) burada.
- `backend/`: Node.js API kodlarım (`server.js`), paket bilgileri ve backend Dockerfile dosyam burada.
- `kubernetes/`: Projenin Kubernetes ortamında ayağa kalkabilmesi için hazırladığım tüm `.yaml` konfigürasyon dosyaları (Deployment, Service, PVC, HPA vb.) bu klasörün içinde.
- `.github/workflows/`: GitHub üzerinden CI/CD süreçlerini otomatik yöneten Actions yaml dosyam burada yer alıyor.

## Projede Kurduğum Bulut Bilişim / DevOps Mimarisi

Ödev yönergesinde istenilen tüm şartları karşılayacak şekilde projeye şu yapıları entegre ettim:

**1. Dockerlaştırma (Containerization)**
Hem frontend hem de backend kısımları için projede ayrı ayrı Dockerfile yazdım. 
- Backend imajının hafif olması adına `node:18-alpine` base imajını kullandım. 
- Frontend için de `nginx:alpine` kullandım. Nginx ayarlarında (`nginx.conf`) `/api` ile başlayan isteklerin CORS hatası vermeden backend container'ına ulaşabilmesi için bir reverse proxy yapılandırması ekledim.

**2. Kubernetes (GKE) Yapılandırmaları**
`kubernetes/` altındaki yaml dosyalarıyla projeyi tam bir mikroservis gibi çalışacak şekilde yapılandırdım:
- **Deployment ve Servisler:** Backend, frontend ve veritabanı (postgres) için ayrı ayrı Deployment objeleri oluşturdum. Frontend uygulamasına tarayıcıdan erişilmesi gerektiği için onun Servis tipini `LoadBalancer` yaptım. Backend ve veritabanı ise dışarıdan erişime kapalı, sadece cluster içinden haberleşebilmeleri için `ClusterIP` ile bırakıldı.
- **Kesintisiz Güncelleme (Rolling Update):** Kodda değişiklik yapıp yeni bir versiyon çıktığımda sistemin tamamen durup çökmemesi için deployment dosyalarına `RollingUpdate` stratejisi verdim. (Herhangi bir sorunda `kubectl rollout undo` komutuyla versiyon geri alınabilmesini de destekliyor).
- **Otomatik Ölçeklendirme (HPA):** Sisteme anlık yük binerse diye frontend için HorizontalPodAutoscaler (HPA) yazdım. İşlemci (CPU) kullanımı %50'yi geçerse sistem pod sayısını kendiliğinden artırıyor.
- **Kalıcı Depolama (PVC):** Veritabanı podu herhangi bir sebepten çöker veya node kapanırsa kullanıcıların girdiği kitap verilerinin silinmemesi gerekiyordu. Bunun için Postgres'e 1GB boyutunda bir Persistent Volume Claim (PVC) bağladım.
- **Ağ Güvenliği (Network Policy):** Veritabanı güvenliği için araya bir network kuralı koydum. Bu kurala göre sadece üzerinde `app: backend` etiketi olan podlar Postgres'in 5432 portuna istek atabiliyor, frontend veya başka bir yapı doğrudan veritabanına erişemiyor.

**3. CI/CD Pipeline (Otomasyon)**
GitHub deposuna her yeni kod gönderdiğimde (push) işlemlerin otomatik yapılması için bir Action yazdım (`ci-cd.yaml`). 
Süreç her push sonrası şöyle işliyor:
- GitHub ortamında kodlar çekiliyor, frontend ve backend için Docker imajları sıfırdan build ediliyor.
- Bu yeni imajlar Docker Hub hesabıma pushlanıyor.
- Ardından script Google Kubernetes Engine (GKE) cluster'ıma kimlik doğrulaması yapıp bağlanıyor ve `kubectl apply` ile güncel imajları canlı ortama deploy ediyor.

## Uygulamayı Çalıştırma Adımları

Projeyi denemek ve incelemek için isterseniz lokalinizde isterseniz bir K8s cluster'ında ayağa kaldırabilirsiniz.

**Kubernetes (Minikube veya GKE) üzerinde ayağa kaldırmak için:**
Terminalden proje ana dizinine gelip sırasıyla şu komutları çalıştırmak gerekiyor:
```bash
kubectl apply -f kubernetes/postgres.yaml
kubectl apply -f kubernetes/backend.yaml
kubectl apply -f kubernetes/frontend.yaml
kubectl apply -f kubernetes/hpa.yaml
kubectl apply -f kubernetes/network-policy.yaml
```

Objeler oluşturulduktan sonra `kubectl get pods` komutuyla podların hazır olup olmadığına bakabilirsiniz. Minikube kullanıyorsanız siteye girmek için `minikube service frontend` komutunu yazmanız yeterli. GKE kullanıyorsanız LoadBalancer'ın oluşturduğu External IP adresini `kubectl get svc` yazıp bularak tarayıcıya kopyalayabilirsiniz.

**Lokalde (Docker Compose) test etmek için:**
Kubernetes ile uğraşmadan projenin sadece kodlarını ve docker imajlarını test etmek isterseniz, proje dizininde şu komutu çalıştırmanız yeterlidir:
```bash
docker-compose up --build
```

## Karşılaştığım Zorluklar ve Çözüm Yollarım

Projeyi geliştirirken özellikle Kubernetes tarafında birkaç noktada takıldım ve şu şekilde çözdüm:
1. **Veritabanı Kalıcılık Sorunu:** Postgres için PVC bağladığımda pod bir türlü ayağa kalkmadı. Loglarına baktığımda mount ettiğim klasörün boş olmadığını söyleyip hata veriyordu. Biraz araştırınca sorunun Kubernetes'in volume mount ederken varsayılan olarak oluşturduğu `lost+found` gizli klasöründen kaynaklandığını öğrendim. Postgres ayarlarında `PGDATA` environment variable'ını değiştirerek verileri direkt mount dizinine değil de `/pgdata` isimli bir alt klasöre yazmasını sağlayarak sorunu çözdüm.
2. **Podların Çalışma Sırası (Race Condition):** `kubectl apply` ile tüm yaml dosyalarını aynı anda tetiklediğimde backend podu veritabanından daha hızlı açılıyordu. Bu yüzden henüz hazır olmayan db'ye bağlanamayıp kapanıyordu. Bunun önüne geçmek için Node.js kodumun içine bir "retry" (yeniden deneme) döngüsü yazdım. Backend veritabanına bağlanana kadar 5 saniyede bir tekrar deniyor, böylece db geç açılsa bile sistem patlamamış oluyor.
