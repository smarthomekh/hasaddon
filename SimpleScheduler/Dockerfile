ARG BUILD_FROM
FROM ${BUILD_FROM}

# Debian 11 (bullseye) is end-of-life: its packages now live on archive.debian.org
RUN sed -i \
        -e '/bullseye-updates/d' \
        -e 's|http://deb.debian.org/debian-security|http://archive.debian.org/debian-security|g' \
        -e 's|http://security.debian.org/debian-security|http://archive.debian.org/debian-security|g' \
        -e 's|http://deb.debian.org/debian|http://archive.debian.org/debian|g' \
        /etc/apt/sources.list \
    && echo 'Acquire::Check-Valid-Until "false";' > /etc/apt/apt.conf.d/99archive

# Update Packages
RUN apt-get update -y && apt-get upgrade -y

# Setup base
RUN apt-get install -y \
    coreutils \
    wget \
	curl \
	python3 \
	python3-dev \ 
	python3-pip
	
# Install python modules	
RUN pip3 install Flask requests "paho-mqtt<2" pytz psutil

# Copy root filesystem
COPY rootfs /

