FROM mcr.microsoft.com/devcontainers/typescript-node:24-bookworm

# [Optional] Uncomment this section to install additional OS packages.
RUN apt-get update && export DEBIAN_FRONTEND=noninteractive \
    && apt-get -y install --no-install-recommends ripgrep \
    && rm -rf /var/lib/apt/lists/*

# [Optional] Uncomment if you want to install an additional version of node using nvm
# ARG EXTRA_NODE_VERSION=10
# RUN su node -c "source /usr/local/share/nvm/nvm.sh && nvm install ${EXTRA_NODE_VERSION}"

# [Optional] Uncomment if you want to install more global node modules
# RUN su node -c "npm install -g <your-package-list-here>"

# Pre-create Claude Code config dir (mount point for the host's ~/.claude) owned by node
RUN mkdir -p /home/node/.claude && chown -R node:node /home/node/.claude

# Pre-create the GitHub CLI config dir (mount point for the host's ~/.config/gh), otherwise ~/.config belongs to root
RUN mkdir -p /home/node/.config/gh && chown -R node:node /home/node/.config
