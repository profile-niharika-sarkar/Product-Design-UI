import type { LearningPath } from '@/types';

export const containersPath: LearningPath = {
  id: 'containers',
  title: 'Containers before Kubernetes',
  description: 'What is inside a pod, and how the image it runs was made. Useful if Kubernetes errors about images feel vague.',
  level: 'beginner',
  modules: [
    {
      id: 'how-containers-run',
      title: 'How containers run',
      description: 'The difference between an image and a container, and why some stop at once.',
      objectives: ['Tell an image from a container', 'Explain when and why a container stops'],
      lessons: [
        {
          id: 'images-and-containers',
          title: 'Images and containers',
          minutes: 8,
          conceptIds: ['container-process'],
          body: [
            {
              kind: 'text',
              text: 'An image is a read-only package: your application and everything it needs to run. A container is one running copy of it. You can start many containers from the same image.',
            },
            { kind: 'code', language: 'bash', code: 'docker pull nginx:1.27-alpine\ndocker run -d --name web -p 8080:80 nginx:1.27-alpine\ndocker ps' },
            {
              kind: 'text',
              text: 'Anything a container writes to its own file system is lost when the container is removed. Kubernetes replaces containers all the time, so data worth keeping has to live in a volume or another service.',
            },
            {
              kind: 'callout',
              text: 'A container is not a small virtual machine. It is a normal process that has been given its own view of the file system and the network.',
            },
          ],
        },
        {
          id: 'main-process',
          title: 'Why a container stops',
          minutes: 10,
          conceptIds: ['container-process'],
          body: [
            {
              kind: 'text',
              text: 'A container lives exactly as long as its main process. When that process ends, for any reason, the container stops.',
            },
            { kind: 'code', language: 'bash', code: 'docker ps -a\ndocker logs <name>\ndocker inspect --format "{{.Config.Cmd}}" <image>' },
            {
              kind: 'text',
              text: 'A common surprise is a server told to run in the background. The start command returns straight away, the main process is finished, and the container stops although nothing failed.',
            },
            {
              kind: 'callout',
              text: 'In Kubernetes the same mistake shows up as `CrashLoopBackOff` with exit code `0`.',
            },
          ],
        },
      ],
    },
    {
      id: 'building-images',
      title: 'Building images',
      description: 'Images that build quickly and carry only what they need.',
      objectives: ['Order a Dockerfile so that builds stay fast', 'Use a second stage to keep build tools out of production'],
      lessons: [
        {
          id: 'image-layers',
          title: 'Layers and the build cache',
          minutes: 10,
          conceptIds: ['image-layers'],
          body: [
            {
              kind: 'text',
              text: 'Instructions that change files in a Dockerfile each add a layer. Docker reuses a layer if nothing it depends on has changed. Once one layer is rebuilt, every layer after it is rebuilt too.',
            },
            {
              kind: 'code',
              language: 'bash',
              code: 'FROM node:22-alpine\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci\nCOPY . .\nCMD ["node", "server.js"]',
            },
            {
              kind: 'text',
              text: 'Here the dependency list is copied before the source code. Editing a source file leaves `npm ci` in the cache, and the build takes seconds.',
            },
            {
              kind: 'callout',
              text: 'Deleting a file in a later layer doesn’t make the image smaller, or the file secret. It is still there in the layer that added it.',
            },
          ],
        },
        {
          id: 'multi-stage-builds',
          title: 'Smaller images in two stages',
          minutes: 12,
          conceptIds: ['image-layers'],
          body: [
            {
              kind: 'text',
              text: 'Building an application takes compilers and packages that running it doesn’t. A multi-stage build uses one image for building and copies only the result into another.',
            },
            {
              kind: 'code',
              language: 'bash',
              code: 'FROM node:22-alpine AS build\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci\nCOPY . .\nRUN npm run build\n\nFROM nginx:1.27-alpine\nCOPY --from=build /app/dist /usr/share/nginx/html',
            },
            {
              kind: 'text',
              text: 'The final image holds the web server and the built files, and nothing else. It downloads faster, so new pods start sooner.',
            },
            {
              kind: 'callout',
              text: 'Use a specific tag, never `latest`. With `latest`, two nodes can run different versions and nothing in the cluster will say so.',
            },
          ],
        },
      ],
    },
  ],
};
