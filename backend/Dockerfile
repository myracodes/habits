# The API's image, which the host builds from this folder: docker build -t habits-api .
# Two stages: the first one builds the app with the full JDK and Maven; the image only keeps the
# second one, a Java runtime and the app, which is smaller.

# --- Build ---
FROM eclipse-temurin:25-jdk AS build
WORKDIR /build

# Dependencies first: Docker keeps this layer, and skips the download, while pom.xml does not change.
COPY mvnw pom.xml ./
COPY .mvn .mvn
RUN ./mvnw --batch-mode --quiet dependency:go-offline

# The tests run before each commit, and need Docker: not here.
COPY src src
RUN ./mvnw --batch-mode --quiet package -DskipTests \
    && mv target/habits-api-*.jar target/app.jar \
    # The jar holds other jars: unpacked, Java loads them faster, and can keep them in its AOT cache.
    && java -Djarmode=tools -jar target/app.jar extract --destination /app

# --- Run ---
FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=build /app ./

# Made for a small server, such as Render's free one (512 MB, a tenth of a processor):
# - SerialGC: the garbage collector that needs the least memory and processor, for one processor;
# - MaxRAMPercentage: the heap may use 60% of the memory, instead of 25%; the rest is for Java's
#   own needs (loaded classes, compiled code, threads);
# - TieredStopAtLevel=1: only the quick compiler, which starts faster and uses less memory; the
#   slower one optimises more, which this small API does not need;
# - Xss512k: smaller thread stacks than the default 1 MB.
ENV JDK_JAVA_OPTIONS="-XX:+UseSerialGC -XX:MaxRAMPercentage=60 -XX:TieredStopAtLevel=1 -Xss512k"

# The AOT cache: a training run starts the app, without database, and stops it once ready; Java
# records the classes it loaded, ready to use. Each start reads them from the cache instead of
# loading them again from the jars, which takes most of the startup time.
RUN java -XX:AOTCacheOutput=app.aot \
    -Dspring.context.exit=onRefresh -Dspring.flyway.enabled=false \
    -jar app.jar

# Not root: if someone took control of the app, they would not be root in the container.
USER nobody

# The port the app listens to: 8080, or the PORT environment variable that hosts give.
EXPOSE 8080
ENTRYPOINT ["java", "-XX:AOTCache=app.aot", "-jar", "app.jar"]
