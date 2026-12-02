Docker第二周技能比武考核重点

1. 前端静态资源部署： 熟悉 `docker run`、`-v`、`-p` 等命令及参数，能够将本地前端项目目录挂载至 Nginx 容器的 `/usr/share/nginx/html` 目录，配置端口映射，通过浏览器访问前端页面，验证部署效果。

2. Nginx配置文件挂载： 熟悉 Docker 文件挂载操作，能够将本地 Nginx 配置文件挂载至容器 `/etc/nginx/conf.d/default.conf`，掌握 `docker exec` 命令，检查容器内配置文件内容，并通过浏览器验证服务是否正常运行。

3. 容器资源检查： 熟悉 `docker exec`、`ls`、`cat` 等命令，能够进入容器查看 Web 资源目录及 Nginx 配置文件，确认本地文件和容器内文件的挂载关系。

4. 容器日志查看与结果留存： 熟悉 `docker logs`、`docker ps` 等命令，能够查看容器运行状态及访问日志。考试过程中，需按照题目要求将容器状态、目录信息、配置文件内容和日志输出保存至指定文件，统一放在 `~/docker-week2/` 目录下。

重点命令：
- `docker run`：启动容器
- `-p`：配置端口映射
- `-v`：挂载本地文件或目录
- `docker ps`：查看容器运行状态
- `docker exec`：进入运行中的容器
- `docker logs`：查看容器运行日志
- `ls`：查看目录内容
- `cat`：查看文件内容