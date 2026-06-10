pipeline {
    agent {
        node { 
            label 'docker && kubectl' 
        }
    }
    stages {
        stage('Prepare Pipeline') {
            steps {
                script {
                    data = readJSON file: 'package.json'
                }
            }
        }
        stage('Build Image') {
            steps {
                script {
                    imageName = docker.build(
                        "${data.jenkins.docker.registry.address}/${data.jenkins.docker.namespace}/${data.name}:${data.version}"
                    ).imageName()
                }
            }
        }
        
        stage('Push Image') {
            steps {
                script {
                    docker.withRegistry(
                        "${data.jenkins.docker.registry.protocol}://${data.jenkins.docker.registry.address}", 
                        data.jenkins.docker.registry.credential
                    ) {
                        docker.image(
                            imageName
                        ).push()
                    }
                }
            }
        }

        stage('Deploy Kubernetes') {
            steps {
                script {
                    def kubeconfig = env.getProperty("KUBE_CONFIG_" + data.jenkins.kubernetes.cluster.toUpperCase())
                    def messages = sh(
                        script: """
                        sed -i 's|image: .*|image: ${imageName}|' ${data.jenkins.deployment_base_dir}/*.yaml
                        kubectl apply -f ${data.jenkins.deployment_base_dir} -n ${data.jenkins.kubernetes.namespace} --kubeconfig ${kubeconfig}
                        """,
                        returnStdout: true
                    ).trim()
                }
            }
        }
    }
}
