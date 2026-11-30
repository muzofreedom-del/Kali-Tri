export interface FsNode {
  type: 'dir' | 'file';
  name: string;
  permissions: string;
  owner: string;
  size: number;
  updatedAt: string;
  content?: string;
  children?: Record<string, FsNode>;
}

export function createInitialFs(): FsNode {
  return {
    type: 'dir',
    name: '/',
    permissions: 'drwxr-xr-x',
    owner: 'root',
    size: 4096,
    updatedAt: 'Nov 30 01:40',
    children: {
      home: {
        type: 'dir',
        name: 'home',
        permissions: 'drwxr-xr-x',
        owner: 'root',
        size: 4096,
        updatedAt: 'Nov 30 01:40',
        children: {
          kali: {
            type: 'dir',
            name: 'kali',
            permissions: 'drwxr-xr-x',
            owner: 'kali',
            size: 4096,
            updatedAt: 'Nov 30 01:50',
            children: {
              '.zshrc': {
                type: 'file',
                name: '.zshrc',
                permissions: '-rw-r--r--',
                owner: 'kali',
                size: 512,
                updatedAt: 'Nov 30 01:40',
                content: `# Kali Linux NetHunter Zsh Configuration (Tecno Spark 40 ARM64)
export KALI_DEVICE="Tecno Spark 40"
export KALI_ARCH="aarch64"
export WORDLIST_DIR="/usr/share/wordlists"
alias ll="ls -la"
alias ports="nmap -sV -T4"
alias myip="ip -4 addr show wlan0"
`,
              },
              'notes.txt': {
                type: 'file',
                name: 'notes.txt',
                permissions: '-rw-r--r--',
                owner: 'kali',
                size: 248,
                updatedAt: 'Nov 30 01:45',
                content: `Tecno Spark 40 NetHunter Lab Notes
----------------------------------
1. Verify wlan0 interface before running monitor-mode checks.
2. Keep authorized scope targets logged inside ~/loot/.
3. Use 'nmap -sV <target>' or the Nmap visual tool for service audits.
`,
              },
              scripts: {
                type: 'dir',
                name: 'scripts',
                permissions: 'drwxr-xr-x',
                owner: 'kali',
                size: 4096,
                updatedAt: 'Nov 30 01:42',
                children: {
                  'recon.sh': {
                    type: 'file',
                    name: 'recon.sh',
                    permissions: '-rwxr-xr-x',
                    owner: 'kali',
                    size: 314,
                    updatedAt: 'Nov 30 01:42',
                    content: `#!/bin/bash
# Quick Authorized Recon Script
TARGET="\${1:-192.168.1.1}"
echo "[*] Starting service discovery on $TARGET"
nmap -sV -Pn --top-ports 100 "$TARGET" -oN ~/loot/scan.txt
`,
                  },
                },
              },
              loot: {
                type: 'dir',
                name: 'loot',
                permissions: 'drwxr-xr-x',
                owner: 'kali',
                size: 4096,
                updatedAt: 'Nov 30 01:48',
                children: {
                  'lan-audit.nmap': {
                    type: 'file',
                    name: 'lan-audit.nmap',
                    permissions: '-rw-r--r--',
                    owner: 'kali',
                    size: 420,
                    updatedAt: 'Nov 30 01:48',
                    content: `# Nmap 7.95 scan initiated on Tecno Spark 40 NetHunter
Nmap scan report for gateway.local (192.168.1.1)
PORT     STATE SERVICE VERSION
22/tcp   open  ssh     OpenSSH 9.6p1
53/tcp   open  domain  dnsmasq 2.90
80/tcp   open  http    nginx 1.24.0
443/tcp  open  https   nginx 1.24.0
`,
                  },
                },
              },
            },
          },
        },
      },
      etc: {
        type: 'dir',
        name: 'etc',
        permissions: 'drwxr-xr-x',
        owner: 'root',
        size: 4096,
        updatedAt: 'Nov 30 01:00',
        children: {
          'os-release': {
            type: 'file',
            name: 'os-release',
            permissions: '-rw-r--r--',
            owner: 'root',
            size: 215,
            updatedAt: 'Nov 30 01:00',
            content: `PRETTY_NAME="Kali GNU/Linux Rolling (NetHunter)"
NAME="Kali GNU/Linux"
VERSION_ID="2026.2"
ID=kali
ID_LIKE=debian
HOME_URL="https://www.kali.org/"
DEVICE_TARGET="Tecno Spark 40 (ARM64)"
`,
          },
          hosts: {
            type: 'file',
            name: 'hosts',
            permissions: '-rw-r--r--',
            owner: 'root',
            size: 164,
            updatedAt: 'Nov 30 01:00',
            content: `127.0.0.1       localhost
127.0.1.1       kali-spark40
192.168.1.1     gateway.local
192.168.1.10    lab-web.local
`,
          },
        },
      },
      usr: {
        type: 'dir',
        name: 'usr',
        permissions: 'drwxr-xr-x',
        owner: 'root',
        size: 4096,
        updatedAt: 'Nov 30 01:00',
        children: {
          share: {
            type: 'dir',
            name: 'share',
            permissions: 'drwxr-xr-x',
            owner: 'root',
            size: 4096,
            updatedAt: 'Nov 30 01:00',
            children: {
              wordlists: {
                type: 'dir',
                name: 'wordlists',
                permissions: 'drwxr-xr-x',
                owner: 'root',
                size: 4096,
                updatedAt: 'Nov 30 01:00',
                children: {
                  'rockyou-top50.txt': {
                    type: 'file',
                    name: 'rockyou-top50.txt',
                    permissions: '-rw-r--r--',
                    owner: 'root',
                    size: 185,
                    updatedAt: 'Nov 30 01:00',
                    content: `123456\npassword\n12345678\nqwerty\n123456789\nadmin\nletmein\nwelcome\nmonkey\ndragon\n`,
                  },
                  'common.txt': {
                    type: 'file',
                    name: 'common.txt',
                    permissions: '-rw-r--r--',
                    owner: 'root',
                    size: 142,
                    updatedAt: 'Nov 30 01:00',
                    content: `admin\nlogin\napi\n.git\n.env\nbackup\nconfig\ndashboard\nrobots.txt\nsitemap.xml\n`,
                  },
                },
              },
            },
          },
        },
      },
      var: {
        type: 'dir',
        name: 'var',
        permissions: 'drwxr-xr-x',
        owner: 'root',
        size: 4096,
        updatedAt: 'Nov 30 01:00',
        children: {
          log: {
            type: 'dir',
            name: 'log',
            permissions: 'drwxr-xr-x',
            owner: 'root',
            size: 4096,
            updatedAt: 'Nov 30 01:00',
            children: {
              'nethunter.log': {
                type: 'file',
                name: 'nethunter.log',
                permissions: '-rw-r-----',
                owner: 'root',
                size: 290,
                updatedAt: 'Nov 30 01:40',
                content: `[01:40:02] Chroot /data/local/nhsystem/kali-arm64 mounted cleanly
[01:40:03] Device profile: Tecno Spark 40 (aarch64 Android 14 HiOS)
[01:40:04] Interfaces initialized: lo, wlan0, rmnet_data0
[01:40:05] Kali NetHunter services ready
`,
              },
            },
          },
        },
      },
    },
  };
}

export function resolvePath(cwd: string, target: string, home = '/home/kali'): string {
  let raw = target.trim();
  if (!raw || raw === '~') return home;
  if (raw.startsWith('~/')) {
    raw = `${home}/${raw.slice(2)}`;
  }
  const combined = raw.startsWith('/') ? raw : `${cwd === '/' ? '' : cwd}/${raw}`;
  const parts = combined.split('/').filter(Boolean);
  const stack: string[] = [];
  for (const part of parts) {
    if (part === '.') continue;
    if (part === '..') {
      stack.pop();
    } else {
      stack.push(part);
    }
  }
  return '/' + stack.join('/');
}

export function getNodeAtPath(root: FsNode, absPath: string): FsNode | null {
  if (absPath === '/') return root;
  const parts = absPath.split('/').filter(Boolean);
  let curr: FsNode = root;
  for (const part of parts) {
    if (curr.type !== 'dir' || !curr.children || !curr.children[part]) {
      return null;
    }
    curr = curr.children[part];
  }
  return curr;
}

function cloneAndMutateParent(
  root: FsNode,
  absPath: string,
  mutator: (children: Record<string, FsNode>, leafName: string) => void
): { nextRoot: FsNode; error?: string } {
  const parts = absPath.split('/').filter(Boolean);
  if (parts.length === 0) {
    return { nextRoot: root, error: 'Cannot modify root directory' };
  }
  const leafName = parts[parts.length - 1];
  const parentParts = parts.slice(0, -1);

  const cloneNode = (node: FsNode): FsNode => ({
    ...node,
    children: node.children ? { ...node.children } : undefined,
  });

  const nextRoot = cloneNode(root);
  let curr = nextRoot;
  for (const p of parentParts) {
    if (curr.type !== 'dir' || !curr.children || !curr.children[p]) {
      return { nextRoot: root, error: `No such file or directory: ${absPath}` };
    }
    curr.children[p] = cloneNode(curr.children[p]);
    curr = curr.children[p];
  }

  if (curr.type !== 'dir' || !curr.children) {
    return { nextRoot: root, error: `Not a directory: /${parentParts.join('/')}` };
  }

  mutator(curr.children, leafName);
  return { nextRoot };
}

export function listDirEntries(root: FsNode, absPath: string, includeHidden = false): FsNode[] | null {
  const node = getNodeAtPath(root, absPath);
  if (!node || node.type !== 'dir' || !node.children) return null;
  return Object.values(node.children)
    .filter((entry) => includeHidden || !entry.name.startsWith('.'))
    .sort((a, b) => {
      if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
}

export function writeFileNode(
  root: FsNode,
  absPath: string,
  content: string,
  owner = 'kali'
): { nextRoot: FsNode; error?: string } {
  const existing = getNodeAtPath(root, absPath);
  if (existing && existing.type === 'dir') {
    return { nextRoot: root, error: `Is a directory: ${absPath}` };
  }
  return cloneAndMutateParent(root, absPath, (children, leafName) => {
    children[leafName] = {
      type: 'file',
      name: leafName,
      permissions: existing?.permissions ?? '-rw-r--r--',
      owner: existing?.owner ?? owner,
      size: content.length,
      updatedAt: 'Nov 30 01:56',
      content,
    };
  });
}

export function makeDirNode(
  root: FsNode,
  absPath: string,
  owner = 'kali'
): { nextRoot: FsNode; error?: string } {
  const existing = getNodeAtPath(root, absPath);
  if (existing) {
    return { nextRoot: root, error: `File exists: ${absPath}` };
  }
  return cloneAndMutateParent(root, absPath, (children, leafName) => {
    children[leafName] = {
      type: 'dir',
      name: leafName,
      permissions: 'drwxr-xr-x',
      owner,
      size: 4096,
      updatedAt: 'Nov 30 01:56',
      children: {},
    };
  });
}

export function removeNode(
  root: FsNode,
  absPath: string
): { nextRoot: FsNode; error?: string } {
  const existing = getNodeAtPath(root, absPath);
  if (!existing) {
    return { nextRoot: root, error: `No such file or directory: ${absPath}` };
  }
  return cloneAndMutateParent(root, absPath, (children, leafName) => {
    delete children[leafName];
  });
}
